import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FRIEND_ROOM_CONFIG } from '../src/shared/config';
import { getCustomChallengeSequence } from '../src/shared/customChallenge';
import { resolveInitialAppLanding } from '../src/shared/navigation';
import {
  classifyJoinOrRoomToken,
  parseOpenGameQueryTokens,
} from '../src/shared/shareLinks';
import type { CustomChallenge, KeyLogEntry } from '../src/shared/types';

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

function makeValidKeyLog(length: number, stepMs = 175, startMs = 120): KeyLogEntry[] {
  return Array.from({ length }, (_, idx) => [idx, startMs + idx * stepMs, true] as const);
}

describe('OpenGame Custom Challenge invite routing & ChallengeDO cross-browser sync', () => {
  let activeStorage = new Map<string, string>();
  let mockLocationSearch = '';

  beforeEach(() => {
    activeStorage = new Map<string, string>();
    mockLocationSearch = '';
    const storageApi = {
      getItem: (k: string) => activeStorage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        activeStorage.set(k, String(v));
      },
      removeItem: (k: string) => {
        activeStorage.delete(k);
      },
      clear: () => activeStorage.clear(),
    };
    vi.stubGlobal('localStorage', storageApi);
    vi.stubGlobal('window', {
      localStorage: storageApi,
      location: {
        get search() {
          return mockLocationSearch;
        },
        origin: 'https://opengame.io',
        pathname: '/g/j7xcpv5222',
        get href() {
          return `https://opengame.io/g/j7xcpv5222${mockLocationSearch}`;
        },
      },
      sessionStorage: {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => undefined,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('separates 6-char Custom Challenge join codes from 5-char Friend Room codes and ignores OpenGame ?c= metadata', () => {
    const parsedChallenge = parseOpenGameQueryTokens('?c=6e3fb6&join=JF9KPI');
    expect(parsedChallenge.roomCode).toBeUndefined();
    expect(parsedChallenge.challengeId).toBe('JF9KPI');

    const parsedRoom = parseOpenGameQueryTokens('?c=6e3fb6&join=k7q2m');
    expect(parsedRoom.roomCode).toBe('K7Q2M');
    expect(parsedRoom.challengeId).toBeUndefined();

    expect(classifyJoinOrRoomToken('ABCDEFG')).toEqual({});
    expect(classifyJoinOrRoomToken('JF9KPI')).toEqual({ challengeCode: 'JF9KPI' });
    expect(classifyJoinOrRoomToken('K7Q2M')).toEqual({ roomCode: 'K7Q2M' });
  });

  it('keeps localStore.getInit inviteRoomCode null for 6-char ?join=JF9KPI and routes directly to custom-challenge', async () => {
    const { localStore } = await import('../src/client/engine/localStore');
    const { getOpenGameInviteCode } = await import('../src/client/engine/opengameBridge');

    const room = await localStore.createRoom({ sequenceMode: 'classic', seriesFormat: 3 });
    expect(room.code).toHaveLength(FRIEND_ROOM_CONFIG.codeLength);

    // 6-char custom challenge link from another browser (not in localStorage)
    mockLocationSearch = '?c=6e3fb6&join=JF9KPI';
    const init = await localStore.getInit();
    expect(init.inviteRoomCode).toBeNull();
    expect(init.postCustomChallengeId).toBeNull();

    const ogInvite = classifyJoinOrRoomToken(getOpenGameInviteCode());
    expect(ogInvite.roomCode).toBeUndefined();
    expect(ogInvite.challengeCode).toBe('JF9KPI');

    const landing = resolveInitialAppLanding({
      init,
      launchIntent: null,
      postDataChallengeId: null,
      urlChallengeId: ogInvite.challengeCode,
    });
    expect(landing).toEqual({
      screen: 'custom-challenge',
      challengeId: 'JF9KPI',
      view: null,
      missingChallenge: false,
      focusResults: false,
      autoStartGhost: false,
      autoJoinLive: false,
    });

    // 5-char Friend Room code still populates inviteRoomCode properly
    mockLocationSearch = `?c=6e3fb6&join=${room.code}`;
    const roomInit = await localStore.getInit();
    expect(roomInit.inviteRoomCode).toBe(room.code);
  });

  it('persists Custom Challenges in ChallengeDO SQLite, preserves unlimited expiry, and blocks IDOR / invalid logs', async () => {
    const { ChallengeDO } = await import('../server/src/ChallengeDO');
    const doInstance = new ChallengeDO(
      { storage: { sql: createMockSqlStorage() } } as unknown as DurableObjectState,
      {} as never
    );

    const now = Date.now();
    const challenge: CustomChallenge = {
      id: 'c_host_1',
      hostUserId: 'host_u1',
      hostUsername: 'Uzkay',
      hostAvatarUrl: null,
      postUrl: 'https://opengame.io/g/j7xcpv5222?join=JF9KPI',
      joinCode: 'JF9KPI',
      dayKey: '2026-12-18',
      mode: 'ghost',
      ruleId: 'az',
      canonicalRuleId: 'custom_az',
      explainerClipId: 'custom_az',
      ruleLabel: 'A -> Z Classic',
      ruleDescription: 'Classic A to Z.',
      customTitle: 'Beat My Run',
      sequence: getCustomChallengeSequence('az'),
      limitMs: 30_000,
      clickOnly: false,
      suddenDeath: false,
      blackoutImmediate: false,
      mirrored: false,
      playerLimit: 50,
      durationValue: null,
      durationUnit: 'hours',
      approveJoiners: false,
      status: 'open',
      hostTimeMs: 4700,
      hostGhost: {
        userId: 'host_u1',
        username: 'Uzkay',
        avatarUrl: null,
        totalMs: 4700,
        offsetsMs: Array.from({ length: 26 }, (_, i) => i * 180),
      },
      participants: {
        host_u1: {
          userId: 'host_u1',
          username: 'Uzkay',
          avatarUrl: null,
          status: 'approved',
          requestedAt: now,
        },
      },
      entries: [
        {
          userId: 'host_u1',
          username: 'Uzkay',
          avatarUrl: null,
          bestTimeMs: 4700,
          completed: true,
          beatHost: false,
          accuracyPct: 100,
          updatedAt: now,
        },
      ],
      createdAt: now,
      expiresAt: null,
      closedAt: null,
    };

    const createRes = await doInstance.fetch(
      new Request('https://do.internal/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'host_u1' },
        body: JSON.stringify({ challenge }),
      })
    );
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as { challenge: CustomChallenge };
    expect(createdJson.challenge.expiresAt).toBeNull();
    expect(createdJson.challenge.joinCode).toBe('JF9KPI');

    // Non-host IDOR overwrite is rejected
    const idorRes = await doInstance.fetch(
      new Request('https://do.internal/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'attacker_u2' },
        body: JSON.stringify({ challenge: { ...challenge, hostUserId: 'attacker_u2' } }),
      })
    );
    expect(idorRes.status).toBe(403);

    // Fetch by joinCode works
    const getRes = await doInstance.fetch(
      new Request('https://do.internal/challenges/jf9kpi', { method: 'GET' })
    );
    expect(getRes.status).toBe(200);

    // Attempt with spoofed entry.userId is rejected (403)
    const spoofRes = await doInstance.fetch(
      new Request('https://do.internal/challenges/JF9KPI/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'friend_u2' },
        body: JSON.stringify({
          entry: {
            userId: 'someone_else',
            username: 'FriendTwo',
            avatarUrl: null,
            bestTimeMs: 4200,
            completed: true,
            beatHost: true,
            accuracyPct: 100,
            updatedAt: now,
          },
          keyLog: makeValidKeyLog(26, 165),
        }),
      })
    );
    expect(spoofRes.status).toBe(403);

    // Valid friend attempt beats host and appears on challenge
    const attemptRes = await doInstance.fetch(
      new Request('https://do.internal/challenges/JF9KPI/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Verified-User': 'friend_u2' },
        body: JSON.stringify({
          entry: {
            userId: 'friend_u2',
            username: 'FriendTwo',
            avatarUrl: null,
            bestTimeMs: 4100,
            completed: true,
            beatHost: true,
            accuracyPct: 100,
            updatedAt: now,
          },
          participant: {
            userId: 'friend_u2',
            username: 'FriendTwo',
            avatarUrl: null,
            status: 'approved',
            requestedAt: now,
          },
          keyLog: makeValidKeyLog(26, 164),
          inputMode: 'keyboard',
          falseStarted: false,
        }),
      })
    );
    expect(attemptRes.status).toBe(200);
    const updatedJson = (await attemptRes.json()) as { challenge: CustomChallenge };
    const friendEntry = updatedJson.challenge.entries.find((e) => e.userId === 'friend_u2');
    expect(friendEntry?.completed).toBe(true);
    expect(friendEntry?.beatHost).toBe(true);
    expect(friendEntry?.bestTimeMs).toBeLessThan(4700);
  });

  it('hydrates a remote Custom Challenge across an empty second browser via apiClient.getInit() and submits attempts back to the host', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_MULTIPLAYER_URL', 'https://atoz-1v1-multiplayer.streamlaughs.workers.dev');

    const { ChallengeDO } = await import('../server/src/ChallengeDO');
    const doInstance = new ChallengeDO(
      { storage: { sql: createMockSqlStorage() } } as unknown as DurableObjectState,
      {} as never
    );

    const tokenUsers = new Map<string, string>();
    const fetchLog: string[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(typeof input === 'string' ? input : input.toString());
      fetchLog.push(`${init?.method ?? 'GET'} ${url.pathname}`);
      if (url.pathname === '/api/session' && init?.method === 'POST') {
        const body = JSON.parse(String(init.body ?? '{}')) as {
          player?: { userId?: string };
        };
        const uid = body.player?.userId ?? 'anon';
        const tok = `tok_${uid}`;
        tokenUsers.set(tok, uid);
        return new Response(JSON.stringify({ ok: true, token: tok }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.pathname.startsWith('/api/challenges')) {
        const headers = new Headers(init?.headers ?? {});
        const auth = headers.get('Authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
        const verifiedUser = tokenUsers.get(auth) ?? '';
        const internalHeaders = new Headers(headers);
        if (verifiedUser) internalHeaders.set('X-Verified-User', verifiedUser);
        const target = new URL(`https://do.internal${url.pathname.replace(/^\/api/, '')}${url.search}`);
        return doInstance.fetch(
          new Request(target, {
            method: init?.method ?? 'GET',
            headers: internalHeaders,
            ...(init?.body !== undefined ? { body: init.body } : {}),
          })
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    const { apiClient } = await import('../src/client/engine/apiClient');

    // Browser A (Host): create challenge and record benchmark ghost
    const hostStore = new Map<string, string>();
    activeStorage = hostStore;
    mockLocationSearch = '';
    await apiClient.getInit();

    const created = await apiClient.createCustomChallenge({
      mode: 'ghost',
      ruleId: 'az',
      limitSec: 30,
      customTitle: 'Cross Browser Custom',
      playerLimit: null,
      playerNoLimit: true,
      durationValue: 24,
      durationUnit: 'hours',
      durationNoLimit: false,
      approveJoiners: false,
      recordedGhost: {
        ruleId: 'az',
        limitMs: 30_000,
        sequence: getCustomChallengeSequence('az'),
        timeMs: 5000,
        offsetsMs: Array.from({ length: 26 }, (_, i) => i * 200),
        accuracyPct: 100,
      },
    });
    const joinCode = created.view.challenge.joinCode!;
    expect(joinCode).toHaveLength(6);

    // Browser B (Friend): brand new browser runtime + empty localStorage, opening OpenGame share URL ?c=6e3fb6&join=<code>
    vi.resetModules();
    const { apiClient: friendApiClient } = await import('../src/client/engine/apiClient');
    const friendStore = new Map<string, string>();
    activeStorage = friendStore;
    mockLocationSearch = `?c=6e3fb6&join=${joinCode}`;

    const friendInit = await friendApiClient.getInit();
    expect({ fetchLog, customChallenge: friendInit.customChallenge?.challenge.joinCode }).toEqual({
      fetchLog: expect.arrayContaining([`GET /api/challenges/${joinCode}`]),
      customChallenge: joinCode,
    });
    expect(friendInit.inviteRoomCode).toBeNull();
    expect(friendInit.customChallenge?.challenge.joinCode).toBe(joinCode);
    expect(friendInit.customChallenge?.challenge.hostTimeMs).toBe(5000);
    expect(friendInit.profile?.userId).toBeTruthy();
    expect(friendInit.profile?.userId).not.toBe(friendInit.customChallenge?.challenge.hostUserId);
    expect(friendInit.postCustomChallengeId).toBe(created.challengeId);

    const friendLanding = resolveInitialAppLanding({
      init: friendInit,
      launchIntent: null,
      postDataChallengeId: null,
      urlChallengeId: joinCode,
    });
    expect(friendLanding.screen).toBe('custom-challenge');
    expect(friendLanding.missingChallenge).toBe(false);

    // Friend joins, plays, and beats host
    await friendApiClient.joinCustomChallenge(created.challengeId);
    const start = await friendApiClient.startCustomChallenge(created.challengeId, false);
    const finish = await friendApiClient.finishCustomChallenge({
      raceId: start.raceId,
      keyLog: makeValidKeyLog(start.sequence.length, 160),
      mistakes: 0,
      falseStarted: false,
      inputMode: 'keyboard',
    });
    expect(finish.passed).toBe(true);
    expect(finish.timeMs).toBeLessThan(5000);
    expect(finish.beatHost).toBe(true);

    // Host reloads challenge and sees Friend's attempt from ChallengeDO
    vi.resetModules();
    const { apiClient: hostReloadApi } = await import('../src/client/engine/apiClient');
    activeStorage = hostStore;
    mockLocationSearch = '';
    const hostView = await hostReloadApi.getCustomChallenge(created.challengeId);
    expect(hostView.view.standings.length).toBeGreaterThanOrEqual(2);
    expect(hostView.view.standings[0]?.beatHost).toBe(true);
    expect(hostView.view.hostBeatenByUsername).toBeTruthy();
    expect(fetchLog).toContain(`POST /api/challenges/${created.challengeId}/attempt`);
  });
});
