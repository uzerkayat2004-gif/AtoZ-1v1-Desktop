import { DurableObject } from 'cloudflare:workers';
import type { BeatChallengePayload } from '../../src/shared/beatChallenge';
import { getUtcDayKey, isValidDayKey } from '../../src/shared/calendar';
import { FRIEND_ROOM_CONFIG } from '../../src/shared/config';
import { getCustomChallengeJoinedCount } from '../../src/shared/customChallenge';
import {
  generateBeatJoinCode,
  isValidBeatJoinCode,
  normalizeBeatJoinCode,
  normalizeChallengeJoinCode,
} from '../../src/shared/shareLinks';
import type {
  CustomChallenge,
  CustomChallengeEntry,
  CustomChallengeParticipant,
  KeyLogEntry,
  RaceInputMode,
} from '../../src/shared/types';
import { describeValidationRejection, validateKeyLog } from '../../src/shared/validation';
import { internalJson, readBoundedJson } from './security';
import type { Env } from './types';

const MAX_CHALLENGE_TTL_MS = 35 * 86_400_000;
const BEAT_CHALLENGE_TTL_MS = 30 * 86_400_000;

function sanitizePlainText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function cleanUsername(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw
    .trim()
    .replace(/^u\/+/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
  return cleaned || 'Player';
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export class ChallengeDO extends DurableObject<Env> {
  private schemaReady = false;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  private get sql(): SqlStorage {
    return this.ctx.storage.sql;
  }

  private ensureSchema(): void {
    if (this.schemaReady) return;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS custom_challenges (
        id TEXT PRIMARY KEY,
        join_code TEXT UNIQUE NOT NULL,
        host_user_id TEXT NOT NULL,
        day_key TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_custom_challenges_host
        ON custom_challenges (host_user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_custom_challenges_created
        ON custom_challenges (created_at DESC);
      CREATE TABLE IF NOT EXISTS beat_challenges (
        code TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
    this.schemaReady = true;
  }

  private getChallengeByIdOrCode(rawKey: string): CustomChallenge | null {
    this.ensureSchema();
    const raw = rawKey.trim();
    if (!raw) return null;
    const code = normalizeChallengeJoinCode(raw);
    const rows = this.sql
      .exec<{ payload_json: string }>(
        'SELECT payload_json FROM custom_challenges WHERE id = ? OR join_code = ? LIMIT 1',
        raw,
        code
      )
      .toArray();
    const row = rows[0];
    if (!row?.payload_json) return null;
    try {
      return JSON.parse(row.payload_json) as CustomChallenge;
    } catch {
      return null;
    }
  }

  private saveNormalizedChallenge(
    challenge: CustomChallenge,
    authedUserId: string
  ):
    | { ok: true; challenge: CustomChallenge }
    | { ok: false; status: number; error: string } {
    this.ensureSchema();
    const joinCode = normalizeChallengeJoinCode(challenge.joinCode ?? '');
    if (!joinCode || joinCode.length < 4) {
      return { ok: false, status: 400, error: 'Invalid joinCode.' };
    }
    const cleanId = sanitizePlainText(challenge.id, 80);
    if (cleanId.length < 4) {
      return { ok: false, status: 400, error: 'Invalid challenge id.' };
    }

    const existingRows = this.sql
      .exec<{ id: string; join_code: string; host_user_id: string }>(
        'SELECT id, join_code, host_user_id FROM custom_challenges WHERE id = ? OR join_code = ? LIMIT 1',
        cleanId,
        joinCode
      )
      .toArray();
    const existing = existingRows[0];
    if (existing) {
      if (existing.host_user_id !== authedUserId) {
        return { ok: false, status: 403, error: 'You cannot overwrite another player challenge.' };
      }
      if (existing.id !== cleanId) {
        return { ok: false, status: 409, error: 'That challenge join code is already in use.' };
      }
    }

    const now = Date.now();
    const createdAt =
      typeof challenge.createdAt === 'number' &&
      Number.isFinite(challenge.createdAt) &&
      challenge.createdAt > now - 365 * 86_400_000 &&
      challenge.createdAt <= now + 60_000
        ? Math.round(challenge.createdAt)
        : now;
    const dayKey =
      typeof challenge.dayKey === 'string' && isValidDayKey(challenge.dayKey)
        ? challenge.dayKey
        : getUtcDayKey(createdAt, null);
    const hasExpiry = challenge.expiresAt !== null && challenge.expiresAt !== undefined;
    const rawExpires =
      hasExpiry && typeof challenge.expiresAt === 'number' && Number.isFinite(challenge.expiresAt)
        ? Math.round(challenge.expiresAt)
        : createdAt + MAX_CHALLENGE_TTL_MS;
    const dbExpiresAt = hasExpiry
      ? existing
        ? Math.min(createdAt + MAX_CHALLENGE_TTL_MS, rawExpires)
        : Math.min(createdAt + MAX_CHALLENGE_TTL_MS, Math.max(now + 60_000, rawExpires))
      : createdAt + MAX_CHALLENGE_TTL_MS;
    const expiresAt = hasExpiry ? dbExpiresAt : null;

    const safeSeq = Array.isArray(challenge.sequence)
      ? challenge.sequence
          .filter((ch): ch is string => typeof ch === 'string' && /^[A-Z]$/.test(ch))
          .slice(0, 120)
      : [];
    if (safeSeq.length === 0) {
      return { ok: false, status: 400, error: 'Challenge sequence is required.' };
    }

    const safePostUrl =
      typeof challenge.postUrl === 'string' && /^https?:\/\//i.test(challenge.postUrl.trim())
        ? challenge.postUrl.trim().slice(0, 300)
        : null;
    const safeLiveRoomCode =
      typeof challenge.liveRoomCode === 'string'
        ? normalizeChallengeJoinCode(challenge.liveRoomCode).slice(0, FRIEND_ROOM_CONFIG.codeLength)
        : '';

    const normalized: CustomChallenge = {
      ...challenge,
      id: cleanId,
      hostUserId: authedUserId,
      hostUsername: cleanUsername(challenge.hostUsername),
      hostAvatarUrl: null,
      postUrl: safePostUrl,
      ...(safeLiveRoomCode.length === FRIEND_ROOM_CONFIG.codeLength
        ? { liveRoomCode: safeLiveRoomCode }
        : challenge.liveRoomCode === null
          ? { liveRoomCode: null }
          : {}),
      joinCode,
      dayKey,
      createdAt,
      expiresAt,
      ruleLabel: sanitizePlainText(challenge.ruleLabel, 60, 'Custom Sprint'),
      ruleDescription: sanitizePlainText(challenge.ruleDescription, 180, ''),
      ...(challenge.customTitle ? { customTitle: sanitizePlainText(challenge.customTitle, 80) } : {}),
      ...(challenge.customDescription
        ? { customDescription: sanitizePlainText(challenge.customDescription, 220) }
        : {}),
      sequence: safeSeq,
      limitMs: clampInt(challenge.limitMs, 2000, 120_000, 30_000),
    };

    this.sql.exec(
      `INSERT INTO custom_challenges (id, join_code, host_user_id, day_key, payload_json, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         payload_json = excluded.payload_json,
         expires_at = excluded.expires_at`,
      normalized.id,
      joinCode,
      normalized.hostUserId,
      dayKey,
      JSON.stringify(normalized),
      createdAt,
      dbExpiresAt
    );

    return { ok: true, challenge: normalized };
  }

  override async fetch(request: Request): Promise<Response> {
    this.ensureSchema();
    const url = new URL(request.url);
    const callerId = request.headers.get('X-Verified-User')?.trim() || '';

    if (url.pathname === '/beats' && request.method === 'POST') {
      const parsed = await readBoundedJson<{ beat?: BeatChallengePayload }>(request, 8192);
      if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);
      const raw = parsed.data.beat;
      if (!raw || typeof raw.timeMs !== 'number' || !Number.isFinite(raw.timeMs)) {
        return internalJson({ error: 'Invalid beat challenge payload.' }, 400);
      }
      const seq = Array.isArray(raw.sequence)
        ? raw.sequence.filter((c): c is string => typeof c === 'string' && /^[A-Z]$/.test(c)).slice(0, 80)
        : [];
      if (seq.length < 4) {
        return internalJson({ error: 'Invalid beat challenge sequence.' }, 400);
      }
      const timeMs = Math.max(500, Math.min(180_000, Math.round(raw.timeMs)));
      const rawOffsets = Array.isArray(raw.offsetsMs) ? raw.offsetsMs : [];
      const offsetsMs =
        rawOffsets.length === seq.length && rawOffsets.every((v) => typeof v === 'number' && Number.isFinite(v))
          ? rawOffsets.map((v, i) =>
              i === seq.length - 1 ? timeMs : Math.max(10, Math.min(timeMs, Math.round(v)))
            )
          : seq.map((_, i) => Math.round(((i + 1) / seq.length) * timeMs));
      const cleanBeat: BeatChallengePayload = {
        v: 1,
        name: sanitizePlainText(raw.name, 20, 'Rival'),
        countryCode:
          typeof raw.countryCode === 'string' && /^[A-Z]{2}$/i.test(raw.countryCode.trim())
            ? raw.countryCode.trim().toUpperCase()
            : 'US',
        timeMs,
        modeLabel: sanitizePlainText(raw.modeLabel, 32, 'A→Z Ghost'),
        sequence: seq,
        offsetsMs,
      };
      const code = generateBeatJoinCode();
      const now = Date.now();
      this.sql.exec(
        'DELETE FROM beat_challenges WHERE created_at < ?',
        now - BEAT_CHALLENGE_TTL_MS
      );
      this.sql.exec(
        `INSERT INTO beat_challenges (code, payload_json, created_at) VALUES (?, ?, ?)`,
        code,
        JSON.stringify(cleanBeat),
        now
      );
      return internalJson({ code, beat: cleanBeat }, 201);
    }

    const beatMatch = /^\/beats\/([^/]+)$/.exec(url.pathname);
    if (beatMatch && request.method === 'GET') {
      const code = normalizeBeatJoinCode(decodeURIComponent(beatMatch[1]!));
      if (!isValidBeatJoinCode(code)) {
        return internalJson({ error: 'Invalid beat challenge code.' }, 400);
      }
      const rows = this.sql
        .exec<{ payload_json: string; created_at: number }>(
          'SELECT payload_json, created_at FROM beat_challenges WHERE code = ? LIMIT 1',
          code
        )
        .toArray();
      const row = rows[0];
      if (!row || Date.now() - row.created_at > BEAT_CHALLENGE_TTL_MS) {
        return internalJson({ error: 'Beat challenge not found or expired.' }, 404);
      }
      try {
        return internalJson({ code, beat: JSON.parse(row.payload_json) as BeatChallengePayload });
      } catch {
        return internalJson({ error: 'Invalid stored beat challenge.' }, 500);
      }
    }

    if (url.pathname === '/challenges' && request.method === 'POST') {
      if (!callerId) return internalJson({ error: 'Verified user required.' }, 401);
      const parsed = await readBoundedJson<{ challenge?: CustomChallenge }>(request, 32768);
      if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);
      const ch = parsed.data.challenge;
      if (!ch || !ch.id || !ch.joinCode || ch.hostUserId !== callerId) {
        return internalJson({ error: 'Invalid challenge payload.' }, 400);
      }
      const saved = this.saveNormalizedChallenge(ch, callerId);
      if (!saved.ok) {
        return internalJson({ error: saved.error }, saved.status);
      }
      return internalJson({ challenge: saved.challenge }, 201);
    }

    if (url.pathname === '/challenges/mine' && request.method === 'GET') {
      if (!callerId) return internalJson({ error: 'Verified user required.' }, 401);
      const rows = this.sql
        .exec<{ payload_json: string }>(
          'SELECT payload_json FROM custom_challenges ORDER BY created_at DESC LIMIT 500'
        )
        .toArray();
      const challenges: CustomChallenge[] = [];
      for (const row of rows) {
        try {
          const ch = JSON.parse(row.payload_json) as CustomChallenge;
          if (ch.hostUserId === callerId || Boolean(ch.participants?.[callerId])) {
            challenges.push(ch);
            if (challenges.length >= 30) break;
          }
        } catch {
          // Ignore malformed rows
        }
      }
      return internalJson({ challenges });
    }

    const challengeMatch = /^\/challenges\/([^/]+)(\/attempt)?$/.exec(url.pathname);
    if (challengeMatch) {
      const key = decodeURIComponent(challengeMatch[1]!).trim();
      const sub = challengeMatch[2] ?? '';

      if (!sub && request.method === 'GET') {
        const challenge = this.getChallengeByIdOrCode(key);
        if (!challenge) return internalJson({ error: 'Challenge not found.' }, 404);
        return internalJson({ challenge });
      }

      if (sub === '/attempt' && request.method === 'POST') {
        if (!callerId) return internalJson({ error: 'Verified user required.' }, 401);
        const existing = this.getChallengeByIdOrCode(key);
        if (!existing) return internalJson({ error: 'Challenge not found.' }, 404);

        const now = Date.now();
        if (existing.status === 'closed') {
          return internalJson({ error: 'This challenge is closed.' }, 409);
        }
        if (existing.expiresAt !== null && existing.expiresAt <= now) {
          return internalJson({ error: 'This challenge has expired.' }, 410);
        }

        const parsed = await readBoundedJson<{
          entry?: CustomChallengeEntry;
          participant?: CustomChallengeParticipant;
          keyLog?: KeyLogEntry[];
          inputMode?: RaceInputMode;
          falseStarted?: boolean;
          liveRoomCode?: string | null;
        }>(request, 32768);
        if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);

        const updated: CustomChallenge = {
          ...existing,
          participants: { ...(existing.participants ?? {}) },
          entries: [...(existing.entries ?? [])],
        };
        const isHostCaller = callerId === existing.hostUserId;
        const currentParticipant = existing.participants?.[callerId];
        if (!isHostCaller && currentParticipant?.status === 'declined') {
          return internalJson({ error: 'Join request was declined by host.' }, 403);
        }

        if (parsed.data.liveRoomCode !== undefined && existing.mode === 'live') {
          const cleanRoom =
            typeof parsed.data.liveRoomCode === 'string'
              ? normalizeChallengeJoinCode(parsed.data.liveRoomCode).slice(0, FRIEND_ROOM_CONFIG.codeLength)
              : '';
          if (cleanRoom.length === FRIEND_ROOM_CONFIG.codeLength) {
            if (!isHostCaller && existing.approveJoiners && currentParticipant?.status !== 'approved') {
              return internalJson({ error: 'Approval required before opening a live duel.' }, 403);
            }
            updated.liveRoomCode = cleanRoom;
          }
        }

        if (parsed.data.participant && parsed.data.participant.userId === callerId) {
          const isNewParticipant = !currentParticipant;
          if (
            !isHostCaller &&
            isNewParticipant &&
            !existing.approveJoiners &&
            existing.playerLimit !== null &&
            getCustomChallengeJoinedCount(existing) >= existing.playerLimit
          ) {
            return internalJson({ error: 'This challenge is full.' }, 409);
          }
          const safeStatus = isHostCaller
            ? 'approved'
            : currentParticipant?.status === 'approved'
              ? 'approved'
              : existing.approveJoiners
                ? 'pending'
                : 'approved';
          updated.participants[callerId] = {
            ...parsed.data.participant,
            userId: callerId,
            avatarUrl: null,
            status: safeStatus,
          };
        }

        let validatedMs: number | null = null;
        let validatedAccuracy = 100;

        if (parsed.data.entry) {
          const ent = parsed.data.entry;
          if (ent.userId !== callerId) {
            return internalJson({ error: 'Entry user does not match token.' }, 403);
          }
          const effectiveParticipant = updated.participants[callerId];
          if (!isHostCaller && existing.approveJoiners && effectiveParticipant?.status !== 'approved') {
            return internalJson({ error: 'Join approval required before racing.' }, 403);
          }
          if (ent.bestTimeMs !== null) {
            const effectiveKeyLog =
              Array.isArray(parsed.data.keyLog) && parsed.data.keyLog.length > 0
                ? parsed.data.keyLog
                : Array.isArray(ent.keyLog) && ent.keyLog.length > 0
                  ? ent.keyLog
                  : null;
            if (!effectiveKeyLog) {
              return internalJson(
                { error: 'Verified keystroke log is required for completed challenge attempts.' },
                400
              );
            }
            const lastT = effectiveKeyLog[effectiveKeyLog.length - 1]?.[1] ?? 0;
            const firstT = effectiveKeyLog[0]?.[1] ?? 0;
            const check = validateKeyLog({
              keyLog: effectiveKeyLog,
              expectedLength: existing.sequence.length,
              startedAtMs: Math.max(0, now - Math.max(lastT, firstT)),
              serverNowMs: now,
              falseStarted: Boolean(parsed.data.falseStarted),
              clickOnly: Boolean(existing.clickOnly || existing.mirrored),
              ...(parsed.data.inputMode ? { inputMode: parsed.data.inputMode } : {}),
            });
            if (!check.valid) {
              return internalJson({ error: describeValidationRejection(check.reason) }, 400);
            }
            if (check.flaggedUnverified) {
              return internalJson({ error: 'Attempt flagged as unverified and not posted.' }, 400);
            }
            if (existing.suddenDeath && check.mistakesInLog > 0) {
              return internalJson({ error: 'Sudden Death challenge requires zero mistakes.' }, 400);
            }
            if (check.timeMs === null || check.timeMs > existing.limitMs + 1500) {
              return internalJson({ error: 'Attempt exceeded the challenge time limit.' }, 400);
            }
            validatedMs = check.timeMs;
            validatedAccuracy = check.accuracyPct;
          }

          const cleanEntry: CustomChallengeEntry = {
            ...ent,
            userId: callerId,
            avatarUrl: null,
            bestTimeMs: validatedMs,
            completed: validatedMs !== null,
            beatHost: Boolean(
              !isHostCaller &&
                validatedMs !== null &&
                existing.hostTimeMs !== null &&
                validatedMs < existing.hostTimeMs
            ),
            accuracyPct: validatedMs !== null ? validatedAccuracy : ent.accuracyPct,
            updatedAt: now,
          };

          const prevLeader = [...updated.entries]
            .filter((e) => e.completed && e.bestTimeMs !== null)
            .sort((a, b) => (a.bestTimeMs ?? Infinity) - (b.bestTimeMs ?? Infinity))[0];

          const prevList = updated.entries;
          const others = prevList.filter((e) => e.userId !== callerId);
          const prevMine = prevList.find((e) => e.userId === callerId);
          const bestMine =
            prevMine &&
            prevMine.bestTimeMs !== null &&
            (cleanEntry.bestTimeMs === null || prevMine.bestTimeMs <= cleanEntry.bestTimeMs)
              ? {
                  ...prevMine,
                  updatedAt: now,
                }
              : cleanEntry;
          updated.entries = [...others, bestMine].slice(-200);
          if (isHostCaller && bestMine.bestTimeMs !== null) {
            if (updated.hostTimeMs === null || bestMine.bestTimeMs < updated.hostTimeMs) {
              updated.hostTimeMs = bestMine.bestTimeMs;
            }
          }
          const newLeader = [...updated.entries]
            .filter((e) => e.completed && e.bestTimeMs !== null)
            .sort((a, b) => (a.bestTimeMs ?? Infinity) - (b.bestTimeMs ?? Infinity))[0];
          if (newLeader && newLeader.userId === callerId && prevLeader?.userId !== callerId) {
            updated.leaderChangedAt = now;
            if (isHostCaller && prevLeader && prevLeader.userId !== existing.hostUserId) {
              updated.hostReclaimedAt = now;
            }
          }
        }

        const saved = this.saveNormalizedChallenge(updated, existing.hostUserId);
        if (!saved.ok) {
          return internalJson({ error: saved.error }, saved.status);
        }
        return internalJson({ challenge: saved.challenge });
      }
    }

    return internalJson({ error: 'Not found' }, 404);
  }
}
