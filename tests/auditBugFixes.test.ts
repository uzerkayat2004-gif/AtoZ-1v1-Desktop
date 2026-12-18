import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundEngine } from '../src/client/engine/soundEngine';
import {
  buildOpenGameInviteLink,
  getCanonicalPublicHostLabel,
  getCanonicalPublicOrigin,
  OPENGAME_PUBLIC_HOST_LABEL,
  OPENGAME_PUBLIC_PAGE_URL,
  resolveOpenGamePlayerName,
  submitOpenGameScore,
} from '../src/client/engine/opengameBridge';
import { localStore } from '../src/client/engine/localStore';
import { BOT_PRESETS } from '../src/shared/bots';
import { getCustomChallengeSequence } from '../src/shared/customChallenge';
import {
  classifyJoinOrRoomToken,
  generateBeatJoinCode,
  isValidBeatJoinCode,
  parseOpenGameQueryTokens,
} from '../src/shared/shareLinks';
import { adaptTrollPranksToSequence, getDailyTrollPranks } from '../src/shared/troll';
import type { CustomChallenge, KeyLogEntry, MatchState } from '../src/shared/types';
import { createInitialMatchState } from '../server/src/matchHelpers';

vi.mock('cloudflare:workers', () => ({
  DurableObject: class {
    ctx: unknown;
    env: unknown;
    constructor(ctx: unknown, env: unknown) {
      this.ctx = ctx;
      this.env = env;
    }
  },
}));

function createMockSqlStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    exec<T = Record<string, unknown>>(query: string, ...params: unknown[]) {
      const trimmed = query.trim();
      if (/^SELECT\b/i.test(trimmed)) {
        const rows = db.prepare(trimmed).all(...(params as string[])) as T[];
        return { toArray: () => rows };
      }
      if (params.length === 0) {
        db.exec(trimmed);
        return { toArray: () => [] as T[] };
      }
      db.prepare(trimmed).run(...(params as (string | number | null)[]));
      return { toArray: () => [] as T[] };
    },
  };
}

function createMockKVStorage() {
  const store = new Map<string, unknown>();
  return {
    get: async <T = unknown>(key: string): Promise<T | undefined> => store.get(key) as T | undefined,
    put: async (key: string, value: unknown): Promise<void> => {
      store.set(key, value);
    },
    deleteAll: async (): Promise<void> => {
      store.clear();
    },
    setAlarm: async (_ts: number): Promise<void> => undefined,
    sql: createMockSqlStorage(),
  };
}

function makeValidKeyLog(length: number, stepMs = 175, startMs = 120): KeyLogEntry[] {
  return Array.from({ length }, (_, idx) => [idx, startMs + idx * stepMs, true] as const);
}

describe('Final OpenGame Pre-Submission Bug Audit Regression Suite', () => {
  let memStorage = new Map<string, string>();
  let mockHost = 'opengame.io';
  let mockHostname = 'opengame.io';

  beforeEach(() => {
    memStorage = new Map<string, string>();
    mockHost = 'opengame.io';
    mockHostname = 'opengame.io';
    const storageApi = {
      getItem: (k: string) => memStorage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memStorage.set(k, String(v));
      },
      removeItem: (k: string) => {
        memStorage.delete(k);
      },
      clear: () => memStorage.clear(),
    };
    vi.stubGlobal('localStorage', storageApi);
    vi.stubGlobal('window', {
      localStorage: storageApi,
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
      location: {
        get hostname() {
          return mockHostname;
        },
        get host() {
          return mockHost;
        },
        origin: 'https://opengame.io',
        pathname: '/g/j7xcpv5222',
        href: 'https://opengame.io/g/j7xcpv5222',
        search: '',
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses strictly relative paths for Vite base and all static assets so OpenGame CDN subpaths load cleanly', () => {
    const root = process.cwd();
    const viteCfg = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
    const html = fs.readFileSync(path.join(root, 'src', 'client', 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'src', 'client', 'index.css'), 'utf8');
    const logoTsx = fs.readFileSync(path.join(root, 'src', 'client', 'components', 'Logo.tsx'), 'utf8');
    const howToTsx = fs.readFileSync(
      path.join(root, 'src', 'client', 'components', 'HowToPlayModal.tsx'),
      'utf8'
    );
    const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

    expect(viteCfg).toMatch(/base:\s*['"]\.\/['"]/);
    expect(html).not.toMatch(/href="\/(icon\.svg|favicon-|favicon\.ico)/);
    expect(css).not.toContain('url("/fonts/');
    expect(css).not.toContain("url('/fonts/");
    expect(logoTsx).not.toContain('src="/logo-mark.png');
    expect(howToTsx).not.toContain("'/audio/voice/");
    expect(howToTsx).toContain('resolveWebviewAssetUrl');
    expect(envExample).toContain('VITE_MULTIPLAYER_URL=');
  });

  it('parses BTXXXXXX Beat short codes cleanly and never leaks *.opengame.gg iframe origins or clobbers custom names', async () => {
    const code = generateBeatJoinCode();
    expect(isValidBeatJoinCode(code)).toBe(true);

    const parsed = parseOpenGameQueryTokens(`?c=6e3fb6&join=${code}`);
    expect(parsed.beatCode).toBe(code);
    expect(parsed.roomCode).toBeUndefined();
    expect(parsed.challengeId).toBeUndefined();

    const classified = classifyJoinOrRoomToken(code);
    expect(classified.beatCode).toBe(code);
    expect(classified.roomCode).toBeUndefined();
    expect(classified.challengeCode).toBeUndefined();

    // Preserves explicit user display name against OpenGame default handle
    expect(
      resolveOpenGamePlayerName(
        { id: 'og_1', handle: 'OgDefaultHandle', ogNumber: 7, signedIn: true },
        'UzkayCustom'
      )
    ).toBe('UzkayCustom');
    expect(
      resolveOpenGamePlayerName(
        { id: 'og_1', handle: 'OgDefaultHandle', ogNumber: 7, signedIn: true },
        'Player'
      )
    ).toBe('OgDefaultHandle');

    // Canonical public host overrides internal *.opengame.gg iframe origin
    mockHostname = 'game-123.opengame.gg';
    mockHost = 'game-123.opengame.gg';
    expect(getCanonicalPublicOrigin()).toBe(OPENGAME_PUBLIC_PAGE_URL);
    expect(getCanonicalPublicHostLabel()).toBe(OPENGAME_PUBLIC_HOST_LABEL);
    expect(buildOpenGameInviteLink('JF9KPI')).toBe(`${OPENGAME_PUBLIC_PAGE_URL}?join=JF9KPI`);

    // Invalid sub-min scores must NOT be fabricated/clamped up to 1500ms
    const ok = await submitOpenGameScore('solo_sprint', 900);
    expect(ok).toBe(false);
  });

  it('returns null from SoundEngine.getAudioClockSec and scheduleCountdownAudio when AudioContext stays suspended', () => {
    let ctxState: AudioContextState = 'suspended';
    let currentTime = 4.25;
    class StubAudioContext {
      get state(): AudioContextState {
        return ctxState;
      }
      get currentTime(): number {
        return currentTime;
      }
      sampleRate = 44100;
      destination = {};
      createGain() {
        return {
          connect: vi.fn(),
          gain: { value: 1, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
        };
      }
      createBuffer(_c: number, len: number) {
        const d = new Float32Array(len);
        return { getChannelData: () => d };
      }
      async resume() {
        // Simulates blocked autoplay keeping context suspended when called outside user gesture
      }
    }

    vi.stubGlobal('window', {
      AudioContext: StubAudioContext,
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
      location: { href: 'https://opengame.io/g/j7xcpv5222' },
    });

    const engine = new SoundEngine();
    expect(engine.scheduleCountdownAudio({ stepCount: 3, profile: 'thock' })).toBeNull();
    expect(engine.getAudioClockSec()).toBeNull();

    ctxState = 'running';
    currentTime = 9.5;
    expect(engine.getAudioClockSec()).toBe(9.5);

    ctxState = 'suspended';
    expect(engine.getAudioClockSec()).toBeNull();
  });

  it('adapts Troll pranks onto reversed Moonwalk sequences without target-letter collisions', () => {
    const rawPranks = getDailyTrollPranks('2026-12-18');
    const reversed = Array.from({ length: 26 }, (_, i) => String.fromCharCode(90 - i));
    const adapted = adaptTrollPranksToSequence(rawPranks, reversed);
    for (const p of adapted) {
      const expected = reversed[p.triggerIndex];
      const next = reversed[p.triggerIndex + 1];
      if (p.detourLetter) {
        expect(p.detourLetter).not.toBe(expected);
        if (next) expect(p.detourLetter).not.toBe(next);
      }
      if (p.swapWithLetter) {
        expect(p.swapWithLetter).not.toBe(expected);
        if (next) expect(p.swapWithLetter).not.toBe(next);
      }
      if (p.decoyLetter) {
        expect(p.decoyLetter).not.toBe(expected);
        if (next) expect(p.decoyLetter).not.toBe(next);
      }
    }
  });

  it('persists Beat Challenge short codes in ChallengeDO and blocks closed/expired/unapproved attempts', async () => {
    const { ChallengeDO } = await import('../server/src/ChallengeDO');
    const doInstance = new ChallengeDO(
      { storage: createMockKVStorage() } as unknown as DurableObjectState,
      {} as never
    );

    const postBeat = await doInstance.fetch(
      new Request('https://do.internal/beats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beat: {
            v: 1,
            name: 'Uzkay<script>',
            countryCode: 'in',
            timeMs: 4250,
            modeLabel: 'A->Z Ghost',
            sequence: getCustomChallengeSequence('az'),
            offsetsMs: Array.from({ length: 26 }, (_, i) => (i + 1) * 160),
          },
        }),
      })
    );
    expect(postBeat.status).toBe(201);
    const createdBeat = (await postBeat.json()) as {
      code: string;
      beat: { name: string; countryCode: string; timeMs: number };
    };
    expect(isValidBeatJoinCode(createdBeat.code)).toBe(true);
    expect(createdBeat.beat.name).toBe('Uzkayscript');
    expect(createdBeat.beat.countryCode).toBe('IN');

    const getBeat = await doInstance.fetch(
      new Request(`https://do.internal/beats/${createdBeat.code}`)
    );
    expect(getBeat.status).toBe(200);
    const loadedBeat = (await getBeat.json()) as { code: string; beat: { timeMs: number } };
    expect(loadedBeat.code).toBe(createdBeat.code);
    expect(loadedBeat.beat.timeMs).toBe(4250);

    const badBeat = await doInstance.fetch(new Request('https://do.internal/beats/INVALID1'));
    expect(badBeat.status).toBe(400);

    // Closed and expired challenges reject new attempts cleanly
    const now = Date.now();
    const closedChallenge: CustomChallenge = {
      id: 'c_closed_1',
      hostUserId: 'host_1',
      hostUsername: 'Host',
      hostAvatarUrl: null,
      hostCountryCode: 'US',
      joinCode: 'CL0SED',
      dayKey: '2026-12-18',
      mode: 'ghost',
      ruleId: 'az',
      canonicalRuleId: 'custom_az',
      explainerClipId: 'custom_az',
      ruleLabel: 'A -> Z Classic',
      ruleDescription: 'Classic A to Z.',
      sequence: getCustomChallengeSequence('az'),
      limitMs: 30_000,
      clickOnly: false,
      suddenDeath: false,
      blackoutImmediate: false,
      mirrored: false,
      playerLimit: 50,
      durationMs: null,
      approveJoiners: true,
      status: 'closed',
      hostTimeMs: 4500,
      hostGhost: null,
      hostLastActiveAt: now,
      participants: {
        host_1: {
          userId: 'host_1',
          username: 'Host',
          avatarUrl: null,
          countryCode: 'US',
          status: 'approved',
          requestedAt: now,
        },
      },
      entries: [],
      createdAt: now,
      expiresAt: null,
      closedAt: now,
    };
    await doInstance.fetch(
      new Request('https://do.internal/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'host_1' },
        body: JSON.stringify({ challenge: closedChallenge }),
      })
    );
    const closedAttempt = await doInstance.fetch(
      new Request('https://do.internal/challenges/c_closed_1/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'guest_2' },
        body: JSON.stringify({
          keyLog: makeValidKeyLog(26),
          entry: {
            userId: 'guest_2',
            username: 'Guest',
            avatarUrl: null,
            countryCode: 'US',
            bestTimeMs: 4500,
            completed: true,
            beatHost: false,
            accuracyPct: 100,
            updatedAt: now,
          },
        }),
      })
    );
    expect(closedAttempt.status).toBe(409);

    // Unapproved joiner cannot bypass approval on an open approval-required challenge
    const openApprovalChallenge: CustomChallenge = {
      ...closedChallenge,
      id: 'c_approve_1',
      joinCode: 'APPRV1',
      status: 'open',
      closedAt: null,
    };
    await doInstance.fetch(
      new Request('https://do.internal/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'host_1' },
        body: JSON.stringify({ challenge: openApprovalChallenge }),
      })
    );
    const blockedEntry = await doInstance.fetch(
      new Request('https://do.internal/challenges/c_approve_1/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'guest_2' },
        body: JSON.stringify({
          keyLog: makeValidKeyLog(26),
          participant: {
            userId: 'guest_2',
            username: 'Guest',
            avatarUrl: null,
            countryCode: 'US',
            status: 'approved',
            requestedAt: now,
          },
          entry: {
            userId: 'guest_2',
            username: 'Guest',
            avatarUrl: null,
            countryCode: 'US',
            bestTimeMs: 4400,
            completed: true,
            beatHost: true,
            accuracyPct: 100,
            updatedAt: now,
          },
        }),
      })
    );
    expect(blockedEntry.status).toBe(403);
  });

  it('CupDO /summary returns champion: null before Grand Final crowns a winner', async () => {
    const { CupDO } = await import('../server/src/CupDO');
    const cupDo = new CupDO(
      { storage: createMockKVStorage() } as unknown as DurableObjectState,
      {} as never
    );
    const joinRes = await cupDo.fetch(
      new Request('https://do.internal/join?dayKey=2026-12-18', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'u_p1' },
        body: JSON.stringify({
          player: {
            userId: 'u_p1',
            username: 'Alpha',
            rating: 1200,
            countryCode: 'US',
          },
        }),
      })
    );
    expect(joinRes.status).toBe(200);

    const summaryRes = await cupDo.fetch(
      new Request('https://do.internal/summary?dayKey=2026-12-18')
    );
    expect(summaryRes.status).toBe(200);
    const summary = (await summaryRes.json()) as { champion: unknown; humanCount: number };
    expect(summary.humanCount).toBe(1);
    expect(summary.champion).toBeNull();
  });

  it('MatchDO readyBy marks both humans ready when startImmediately is set and forfeiting in ready-check cancels cleanly', async () => {
    const p1 = { userId: 'u_1', username: 'P1', avatarUrl: null, rating: 1000, isBot: false };
    const p2 = { userId: 'u_2', username: 'P2', avatarUrl: null, rating: 1000, isBot: false };
    const immediate = createInitialMatchState({
      matchId: 'rm_test_1',
      mode: 'duel-daily',
      queueOrigin: 'duel-daily',
      unrankedBotFallback: false,
      players: [p1, p2],
      sequenceMode: 'classic',
      seriesFormat: 3,
      startImmediately: true,
    });
    expect(immediate.status).toBe('countdown');
    expect(immediate.readyBy['u_1']).toBe(true);
    expect(immediate.readyBy['u_2']).toBe(true);

    const { MatchDO } = await import('../server/src/MatchDO');
    const storage = createMockKVStorage();
    const matchDo = new MatchDO(
      {
        storage,
        getWebSockets: () => [],
      } as unknown as DurableObjectState,
      {} as never
    );

    const initRes = await matchDo.fetch(
      new Request('https://do.internal/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: 'm_rc_cancel',
          mode: 'ranked',
          queueOrigin: 'ranked',
          unrankedBotFallback: false,
          players: [p1, p2],
          sequenceMode: 'classic',
          seriesFormat: 3,
        }),
      })
    );
    expect(initRes.status).toBe(201);

    const forfeitRes = await matchDo.fetch(
      new Request('https://do.internal/forfeit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'u_1' },
      })
    );
    expect(forfeitRes.status).toBe(200);
    const { match } = (await forfeitRes.json()) as { match: MatchState };
    expect(match.status).toBe('cancelled');
    expect(match.winnerUserId).toBeNull();
    expect(match.eloChanges).toBeUndefined();
  });

  it('localStore allows >60s Custom Challenge within 120s limit, blocks replay stat farming, preserves saveRoomGhost code, and keeps all-DNF Dojo split at 0', async () => {
    await localStore.getInit();

    // 1. >60.3s Custom Challenge draft run (90s within 120s limit) passes instead of hitting 60s cap
    const draft = await localStore.startDraftGhostRun({
      mode: 'ghost',
      ruleId: 'az',
      limitSec: 120,
    });
    const slowLog = makeValidKeyLog(draft.sequence.length, 3200, 150);
    const draftFinish = await localStore.finishDraftGhostRun({
      raceId: draft.raceId,
      keyLog: slowLog,
      mistakes: 0,
      falseStarted: false,
    });
    expect(draftFinish.accepted).toBe(true);
    expect(draftFinish.passed).toBe(true);
    expect(draftFinish.timeMs).toBeGreaterThan(60_000);

    // 2. Daily Twist replay should not farm bossesBeaten multiple times on the same day
    const t1 = await localStore.startTwist();
    const beatLog1 = makeValidKeyLog(t1.sequence.length, 95, 100);
    const t1Finish = await localStore.finishTwist({
      raceId: t1.raceId,
      dayKey: t1.dayKey,
      keyLog: beatLog1,
      mistakes: 0,
      falseStarted: false,
      inputMode: t1.twist.clickOnly || t1.twist.mirrored ? 'pointer' : 'keyboard',
    });
    expect(t1Finish.beatBoss).toBe(true);
    const bossesAfterFirst = t1Finish.profile.bossesBeaten ?? 0;

    const t2 = await localStore.startTwist();
    const t2Finish = await localStore.finishTwist({
      raceId: t2.raceId,
      dayKey: t2.dayKey,
      keyLog: makeValidKeyLog(t2.sequence.length, 90, 100),
      mistakes: 0,
      falseStarted: false,
      inputMode: t2.twist.clickOnly || t2.twist.mirrored ? 'pointer' : 'keyboard',
    });
    expect(t2Finish.beatBoss).toBe(true);
    expect(t2Finish.profile.bossesBeaten).toBe(bossesAfterFirst);

    // 3. saveRoomGhost keeps target code instead of allocating a new random code
    const savedGhost = await localStore.saveRoomGhost({
      code: 'k7q2m',
      timeMs: 5200,
      keyLog: makeValidKeyLog(26, 200, 100),
      letterCount: 26,
    });
    expect(savedGhost.room.code).toBe('K7Q2M');
    expect(savedGhost.ghost.totalMs).toBe(5200);

    // 4. All-DNF Dojo round summary reports bestSplitMs: 0 instead of inflating with limitMs
    const dojoStart = await localStore.startDojo({
      botId: BOT_PRESETS[0]!.id,
      sequenceMode: 'classic',
      seriesFormat: 3,
    });
    const dojoId = dojoStart.session.dojoId;
    await localStore.startDojoRound(dojoId, 1);
    await localStore.finishDojoRound({
      dojoId,
      round: 1,
      keyLog: makeValidKeyLog(5, 200, 100),
      falseStarted: false,
      timedOut: true,
    });
    await localStore.startDojoRound(dojoId, 2);
    const finalDojo = await localStore.finishDojoRound({
      dojoId,
      round: 2,
      keyLog: makeValidKeyLog(5, 200, 100),
      falseStarted: false,
      timedOut: true,
    });
    expect(finalDojo.finished).toBe(true);
    expect(finalDojo.summary?.bestSplitMs).toBe(0);
  });
});
