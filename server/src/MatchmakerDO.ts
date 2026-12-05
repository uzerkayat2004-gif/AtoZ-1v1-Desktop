import { DurableObject } from 'cloudflare:workers';
import { MATCHMAKING_CONFIG } from '../../src/shared/config';
import type {
  MatchState,
  QueueParticipant,
  QueueStatusResponse,
  QueueType,
} from '../../src/shared/types';
import { buildBotParticipantForPlayer } from './matchHelpers';
import { internalJson, readBoundedJson } from './security';
import type { Env, MatchInitPayload } from './types';

type WaiterEntry = {
  userId: string;
  queue: QueueType;
  participant: QueueParticipant;
  joinedAt: number;
  lastSeenAt: number;
};

type MatchedRecord = {
  matchId: string;
  queue: QueueType;
  joinedAt: number;
  matchedAt: number;
};

function getAllowedEloGap(waitedMs: number): number {
  let allowed = 100;
  for (const step of MATCHMAKING_CONFIG.gapSchedule) {
    if (waitedMs >= step.elapsedMs) {
      allowed = step.maxEloGap;
    }
  }
  return allowed;
}

export class MatchmakerDO extends DurableObject<Env> {
  private loaded = false;
  private waiters = new Map<string, WaiterEntry>();
  private matched = new Map<string, MatchedRecord>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    const savedWaiters = await this.ctx.storage.get<[string, WaiterEntry][]>('waiters');
    const savedMatched = await this.ctx.storage.get<[string, MatchedRecord][]>('matched');
    if (savedWaiters) this.waiters = new Map(savedWaiters);
    if (savedMatched) this.matched = new Map(savedMatched);
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await this.ctx.storage.put('waiters', [...this.waiters.entries()]);
    await this.ctx.storage.put('matched', [...this.matched.entries()]);
  }

  private pruneStale(now: number): void {
    for (const [uid, entry] of this.waiters.entries()) {
      if (
        now - entry.lastSeenAt > 25_000 ||
        now - entry.joinedAt > MATCHMAKING_CONFIG.staleQueueEntryMs
      ) {
        this.waiters.delete(uid);
      }
    }
    for (const [uid, rec] of this.matched.entries()) {
      if (now - rec.matchedAt > 60_000) {
        this.matched.delete(uid);
      }
    }
  }

  private async spawnHumanMatch(
    a: WaiterEntry,
    b: WaiterEntry,
    queue: QueueType
  ): Promise<MatchState> {
    const matchId = `qm_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const mode = queue === 'duel-daily' ? 'duel-daily' : 'ranked';
    const payload: MatchInitPayload = {
      matchId,
      mode,
      queueOrigin: queue,
      unrankedBotFallback: false,
      players: [a.participant, b.participant],
    };
    const stub = this.env.MATCH.get(this.env.MATCH.idFromName(matchId));
    const res = await stub.fetch('http://do/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const { match } = (await res.json()) as { match: MatchState };
    const now = Date.now();
    this.matched.set(a.userId, { matchId, queue, joinedAt: a.joinedAt, matchedAt: now });
    this.matched.set(b.userId, { matchId, queue, joinedAt: b.joinedAt, matchedAt: now });
    return match;
  }

  private async spawnSmartBotMatch(
    participant: QueueParticipant,
    queue: QueueType
  ): Promise<MatchState> {
    const matchId = `qb_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const bot = buildBotParticipantForPlayer(participant, matchId);
    const mode = queue === 'duel-daily' ? 'duel-daily' : 'ranked';
    const payload: MatchInitPayload = {
      matchId,
      mode,
      queueOrigin: queue,
      unrankedBotFallback: true,
      players: [participant, bot],
      startImmediately: true,
    };
    const stub = this.env.MATCH.get(this.env.MATCH.idFromName(matchId));
    const res = await stub.fetch('http://do/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const { match } = (await res.json()) as { match: MatchState };
    return match;
  }

  private findCompatibleOpponent(seeker: WaiterEntry, now: number): WaiterEntry | null {
    const seekerWait = Math.max(0, now - seeker.joinedAt);
    let best: WaiterEntry | null = null;
    let bestDiff = Number.POSITIVE_INFINITY;

    for (const candidate of this.waiters.values()) {
      if (candidate.userId === seeker.userId || candidate.queue !== seeker.queue) continue;
      const candWait = Math.max(0, now - candidate.joinedAt);
      const maxWait = Math.max(seekerWait, candWait);
      const allowedGap = getAllowedEloGap(maxWait);
      const diff = Math.abs(seeker.participant.rating - candidate.participant.rating);
      if (diff <= allowedGap && diff < bestDiff) {
        bestDiff = diff;
        best = candidate;
      }
    }
    return best;
  }

  override async fetch(request: Request): Promise<Response> {
    await this.ensureLoaded();
    const url = new URL(request.url);
    const now = Date.now();
    this.pruneStale(now);

    if (url.pathname === '/join' && request.method === 'POST') {
      const parsed = await readBoundedJson<{
        queue: QueueType;
        participant: QueueParticipant;
      }>(request);
      if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);

      const { queue, participant } = parsed.data;
      if (queue !== 'ranked' && queue !== 'duel-daily') {
        return internalJson({ error: 'Invalid queue type.' }, 400);
      }

      // Clear previous match marker when explicitly re-queuing
      this.matched.delete(participant.userId);
      const seeker: WaiterEntry = {
        userId: participant.userId,
        queue,
        participant,
        joinedAt: now,
        lastSeenAt: now,
      };

      const opponent = this.findCompatibleOpponent(seeker, now);
      if (opponent) {
        this.waiters.delete(opponent.userId);
        this.waiters.delete(seeker.userId);
        const match = await this.spawnHumanMatch(opponent, seeker, queue);
        await this.persist();
        const resp: QueueStatusResponse = {
          status: 'matched',
          queue,
          waitedMs: 0,
          match,
        };
        return internalJson(resp);
      }

      this.waiters.set(seeker.userId, seeker);
      await this.persist();
      const resp: QueueStatusResponse = {
        status: 'queued',
        queue,
        waitedMs: 0,
      };
      return internalJson(resp);
    }

    if (url.pathname === '/status' && request.method === 'GET') {
      const userId = request.headers.get('X-Verified-User') ?? '';
      if (!userId) return internalJson({ error: 'Unauthorized' }, 401);

      const alreadyMatched = this.matched.get(userId);
      if (alreadyMatched) {
        const matchStub = this.env.MATCH.get(this.env.MATCH.idFromName(alreadyMatched.matchId));
        const mRes = await matchStub.fetch('http://do/state');
        if (mRes.ok) {
          const { match } = (await mRes.json()) as { match: MatchState };
          const resp: QueueStatusResponse = {
            status: 'matched',
            queue: alreadyMatched.queue,
            waitedMs: Math.max(0, alreadyMatched.matchedAt - alreadyMatched.joinedAt),
            match,
          };
          return internalJson(resp);
        }
        this.matched.delete(userId);
      }

      const waiter = this.waiters.get(userId);
      if (!waiter) {
        const idle: QueueStatusResponse = { status: 'idle', queue: null, waitedMs: 0 };
        return internalJson(idle);
      }

      waiter.lastSeenAt = now;
      const waitedMs = Math.max(0, now - waiter.joinedAt);

      const opponent = this.findCompatibleOpponent(waiter, now);
      if (opponent) {
        this.waiters.delete(opponent.userId);
        this.waiters.delete(waiter.userId);
        const match = await this.spawnHumanMatch(waiter, opponent, waiter.queue);
        await this.persist();
        const resp: QueueStatusResponse = {
          status: 'matched',
          queue: waiter.queue,
          waitedMs,
          match,
        };
        return internalJson(resp);
      }

      if (waitedMs >= MATCHMAKING_CONFIG.botFallbackWaitMs) {
        this.waiters.delete(waiter.userId);
        const match = await this.spawnSmartBotMatch(waiter.participant, waiter.queue);
        await this.persist();
        const resp: QueueStatusResponse = {
          status: 'matched',
          queue: waiter.queue,
          waitedMs,
          match,
        };
        return internalJson(resp);
      }

      await this.persist();
      const resp: QueueStatusResponse = {
        status: waitedMs >= 4500 ? 'bot-available' : 'queued',
        queue: waiter.queue,
        waitedMs,
      };
      return internalJson(resp);
    }

    if (url.pathname === '/accept-bot' && request.method === 'POST') {
      const parsed = await readBoundedJson<{
        queue?: QueueType;
        participant?: QueueParticipant;
      }>(request);
      if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);

      const callerId = request.headers.get('X-Verified-User') ?? '';
      const waiter = this.waiters.get(callerId);
      const queue = waiter?.queue ?? (parsed.data.queue === 'duel-daily' ? 'duel-daily' : 'ranked');
      const participant = waiter?.participant ?? parsed.data.participant;
      if (!participant || participant.userId !== callerId) {
        return internalJson({ error: 'Valid participant claim required.' }, 400);
      }

      this.waiters.delete(callerId);
      this.matched.delete(callerId);
      const match = await this.spawnSmartBotMatch(participant, queue);
      await this.persist();
      return internalJson({ match });
    }

    if (url.pathname === '/leave' && request.method === 'POST') {
      const callerId = request.headers.get('X-Verified-User') ?? '';
      this.waiters.delete(callerId);
      this.matched.delete(callerId);
      await this.persist();
      return internalJson({ ok: true });
    }

    return internalJson({ error: 'Not found' }, 404);
  }
}
