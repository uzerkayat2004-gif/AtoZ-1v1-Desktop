import type { BeatChallengePayload } from '../../shared/beatChallenge';
import { getUtcDayKey } from '../../shared/calendar';
import { extractOffsetsFromKeyLog } from '../../shared/ghosts';
import {
  isValidBeatJoinCode,
  isValidChallengeJoinCode,
  normalizeBeatJoinCode,
  normalizeChallengeJoinCode,
} from '../../shared/shareLinks';
import type {
  CupFinishMatchResponse,
  CupMatch,
  CupParticipant,
  CupStartMatchResponse,
  CupTournamentView,
  CustomChallenge,
  CustomChallengeDurationUnit,
  CustomChallengeMode,
  CustomChallengeRecordedGhost,
  CustomChallengeRuleId,
  CustomChallengeView,
  FriendRoom,
  FriendRoomCreateRequest,
  FriendTauntConfig,
  GameSettings,
  GhostRun,
  InitPayload,
  KeyLogEntry,
  LivePulseData,
  MatchEmote,
  MatchState,
  MyChallengesResponse,
  PlayerProfile,
  QueueStatusResponse,
  QueueType,
  RaceInputMode,
  SequenceMode,
} from '../../shared/types';
import { getOpenGameInviteCode } from './opengameBridge';
import { showToast } from '../utils/toast';
import { localStore, setLocalClockOffsetMs } from './localStore';
import type {
  MatchSubscriptionHandlers,
  RoomSubscriptionHandlers,
} from './remoteMultiplayer';

type RemoteMultiplayerModule = typeof import('./remoteMultiplayer');

function getRawMultiplayerUrl(): string {
  const fromMeta =
    typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_MULTIPLAYER_URL ===
      'string'
      ? (import.meta as { env?: Record<string, string | undefined> }).env!.VITE_MULTIPLAYER_URL!
      : '';
  if (fromMeta) return fromMeta;
  const gProc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return typeof gProc?.env?.VITE_MULTIPLAYER_URL === 'string'
    ? gProc.env.VITE_MULTIPLAYER_URL
    : '';
}

function isRemoteMultiplayerConfigured(): boolean {
  const trimmed = getRawMultiplayerUrl().trim().replace(/\/+$/, '');
  return /^(https?|wss?):\/\//i.test(trimmed);
}

function isRemoteMatchId(matchId: string): boolean {
  return /^(qm_|qb_|fr_|rm_)/.test(matchId);
}

let cachedRemote: RemoteMultiplayerModule | null = null;
let remoteLoadPromise: Promise<RemoteMultiplayerModule> | null = null;

async function getRemoteMultiplayer(): Promise<RemoteMultiplayerModule> {
  if (cachedRemote) return cachedRemote;
  if (!remoteLoadPromise) {
    remoteLoadPromise = import('./remoteMultiplayer')
      .then((mod) => {
        cachedRemote = mod;
        return mod;
      })
      .catch((err) => {
        remoteLoadPromise = null;
        throw err;
      });
  }
  return remoteLoadPromise;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let serverClockOffsetMs = 0;
let activeQueueKind: QueueType = 'ranked';
let serverReachable = true;
const activeCupBackend = new Map<string, 'server' | 'local'>();
let lastStartedRemoteCupSession: { dayKey: string; matchId: string } | null = null;

function isCupFallbackError(err: unknown, rm: RemoteMultiplayerModule | null): boolean {
  if (!rm) return true;
  if (err instanceof rm.RemoteNetworkError) return true;
  if (err instanceof rm.RemoteHttpError && (err.status === 404 || err.status >= 500)) {
    return true;
  }
  return false;
}

export async function syncServerClock(serverNowMs?: number): Promise<void> {
  if (typeof serverNowMs === 'number' && Number.isFinite(serverNowMs)) {
    serverClockOffsetMs = serverNowMs - Date.now();
    setLocalClockOffsetMs(serverClockOffsetMs);
  }
}

export function getServerNowMs(): number {
  return Date.now() + serverClockOffsetMs;
}

export function isLiveMultiplayerActive(): boolean {
  return isRemoteMultiplayerConfigured() && serverReachable;
}

function handleMatchSideEffects(match: MatchState, serverNow?: number): void {
  if (serverNow !== undefined) {
    void syncServerClock(serverNow);
  }
  if (match.status === 'finished') {
    localStore.recordRemoteMatchOutcome(match);
  }
}

/**
 * Hybrid desktop API adapter:
 * - Uses Cloudflare Worker + Durable Objects (`remoteMultiplayer`) for Quick Match,
 *   Friend Rooms, and live 1v1 Matches when `VITE_MULTIPLAYER_URL` is configured.
 * - Keeps Solo, Twist, Troll, Cup, Dojo, Custom Challenges, Preferences, and offline
 *   fallback seamlessly powered by `localStore` + OpenGame SDK.
 */
async function syncCustomChallengeToServerBestEffort(
  idOrCode: string,
  opts?: { mergeRemoteEntries?: boolean }
): Promise<CustomChallengeView | null> {
  if (!isRemoteMultiplayerConfigured()) return null;
  let challenge = localStore.getStoredCustomChallengeRaw(idOrCode);
  if (!challenge) return null;
  try {
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    if (opts?.mergeRemoteEntries) {
      try {
        const remote = await rm.remoteMultiplayer.fetchCustomChallenge(challenge.id, claim);
        if (remote?.challenge) {
          const mergedEntries = new Map(
            remote.challenge.entries.map((e) => [e.userId, e] as const)
          );
          for (const localEntry of challenge.entries) {
            const prev = mergedEntries.get(localEntry.userId);
            if (
              !prev ||
              (localEntry.bestTimeMs !== null &&
                (prev.bestTimeMs === null || localEntry.bestTimeMs < prev.bestTimeMs))
            ) {
              mergedEntries.set(localEntry.userId, localEntry);
            }
          }
          challenge = {
            ...challenge,
            participants: {
              ...remote.challenge.participants,
              ...challenge.participants,
            },
            entries: Array.from(mergedEntries.values()),
          };
        }
      } catch {
        // Not created remotely yet or offline — proceed with local challenge
      }
    }
    const res = await rm.remoteMultiplayer.saveCustomChallenge(challenge, claim);
    serverReachable = true;
    if (res?.challenge) {
      return localStore.hydrateCustomChallengeFromServer(res.challenge);
    }
  } catch {
    // Best-effort sync only; local state remains authoritative offline
  }
  return null;
}

async function fetchAndHydrateRemoteCustomChallenge(
  idOrCode: string
): Promise<{ challenge: CustomChallenge; view: CustomChallengeView } | null> {
  if (!isRemoteMultiplayerConfigured()) return null;
  try {
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.fetchCustomChallenge(idOrCode, claim);
    serverReachable = true;
    if (res?.challenge) {
      const view = localStore.hydrateCustomChallengeFromServer(res.challenge);
      return { challenge: res.challenge, view };
    }
  } catch {
    // Fallback cleanly to localStore
  }
  return null;
}

async function hydrateMyCustomChallengesBestEffort(): Promise<void> {
  if (!isRemoteMultiplayerConfigured()) return;
  try {
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.fetchMyCustomChallenges(claim);
    serverReachable = true;
    if (Array.isArray(res?.challenges) && res.challenges.length > 0) {
      localStore.mergeServerCustomChallenges(res.challenges);
    }
  } catch {
    // Offline fallback
  }
}

export const apiClient = {
  ...localStore,

  async getInit(postDataChallengeId?: string | null): Promise<InitPayload> {
    let base = await localStore.getInit(postDataChallengeId);
    if (!isRemoteMultiplayerConfigured()) return base;

    const rawOgInvite = getOpenGameInviteCode();
    const normOgInvite = rawOgInvite ? normalizeChallengeJoinCode(rawOgInvite) : '';
    const customLookupKey =
      postDataChallengeId?.trim() ||
      (isValidChallengeJoinCode(normOgInvite) ? normOgInvite : '');
    const normBeatInvite = rawOgInvite ? normalizeBeatJoinCode(rawOgInvite) : '';
    const beatLookupKey = isValidBeatJoinCode(normBeatInvite) ? normBeatInvite : '';

    try {
      const rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const [cupSettled, challengeSettled, beatSettled] = await Promise.allSettled([
        rm.remoteMultiplayer.fetchCupState(base.postDayKey, claim),
        customLookupKey
          ? fetchAndHydrateRemoteCustomChallenge(customLookupKey)
          : Promise.resolve(null),
        beatLookupKey
          ? rm.remoteMultiplayer.fetchBeatChallenge(beatLookupKey).catch(() => null)
          : Promise.resolve(null),
      ]);

      if (cupSettled.status === 'fulfilled' && cupSettled.value?.cup) {
        serverReachable = true;
        void syncServerClock(cupSettled.value.serverNow);
        base = {
          ...base,
          cupSummary: localStore.getCupSummaryFromView(cupSettled.value.cup),
        };
      }

      if (challengeSettled.status === 'fulfilled' && challengeSettled.value) {
        base = {
          ...base,
          inviteRoomCode: null,
          postCustomChallengeId: challengeSettled.value.challenge.id,
          customChallenge: challengeSettled.value.view,
        };
      }

      if (beatSettled.status === 'fulfilled' && beatSettled.value?.beat) {
        base = {
          ...base,
          inviteRoomCode: null,
        };
      }
    } catch {
      // Offline / unconfigured fallback
    }
    return base;
  },

  async getCupState(dayKey?: string): Promise<CupTournamentView> {
    const dk = dayKey ?? getUtcDayKey();
    if (isRemoteMultiplayerConfigured()) {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.fetchCupState(dk, claim);
        serverReachable = true;
        void syncServerClock(res.serverNow);
        return res.cup;
      } catch (err) {
        if (!isCupFallbackError(err, rm)) throw err;
      }
    }
    return localStore.getCupState(dk);
  },

  async joinCup(dayKey?: string): Promise<CupTournamentView> {
    const dk = dayKey ?? getUtcDayKey();
    if (isRemoteMultiplayerConfigured()) {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.joinCup(dk, claim);
        serverReachable = true;
        void syncServerClock(res.serverNow);
        return res.cup;
      } catch (err) {
        if (!isCupFallbackError(err, rm)) throw err;
      }
    }
    return localStore.joinCup(dk);
  },

  async startCupMatch(matchId: string, dayKey?: string): Promise<CupStartMatchResponse> {
    const dk = dayKey ?? getUtcDayKey();
    const key = `${dk}:${matchId}`;
    if (isRemoteMultiplayerConfigured()) {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const session = await rm.remoteMultiplayer.startCupMatch(dk, matchId, claim);
        serverReachable = true;
        activeCupBackend.set(key, 'server');
        lastStartedRemoteCupSession = { dayKey: dk, matchId };
        return session;
      } catch (err) {
        if (!isCupFallbackError(err, rm)) throw err;
      }
    }
    activeCupBackend.set(key, 'local');
    return localStore.startCupMatch(matchId, dk);
  },

  async getCupMatchState(
    matchId: string,
    dayKey?: string
  ): Promise<{ session: CupStartMatchResponse; serverNow: number }> {
    const dk = dayKey ?? getUtcDayKey();
    const key = `${dk}:${matchId}`;
    if (isRemoteMultiplayerConfigured() && activeCupBackend.get(key) !== 'local') {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.getCupMatchState(dk, matchId, claim);
        void syncServerClock(res.serverNow);
        return res;
      } catch (err) {
        if (activeCupBackend.get(key) === 'server' || !isCupFallbackError(err, rm)) throw err;
      }
    }
    return localStore.getCupMatchState(matchId, dk);
  },

  async readyCupMatch(
    matchId: string,
    dayKey?: string
  ): Promise<{ session: CupStartMatchResponse; serverNow: number }> {
    const dk = dayKey ?? getUtcDayKey();
    const key = `${dk}:${matchId}`;
    if (isRemoteMultiplayerConfigured() && activeCupBackend.get(key) !== 'local') {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.readyCupMatch(dk, matchId, claim);
        void syncServerClock(res.serverNow);
        return res;
      } catch (err) {
        if (activeCupBackend.get(key) === 'server' || !isCupFallbackError(err, rm)) throw err;
      }
    }
    return localStore.readyCupMatch(matchId, dk);
  },

  async startCupRound(
    matchId: string,
    round: number,
    dayKey?: string
  ): Promise<{ session: CupStartMatchResponse; serverNow: number }> {
    const dk = dayKey ?? getUtcDayKey();
    const key = `${dk}:${matchId}`;
    if (isRemoteMultiplayerConfigured() && activeCupBackend.get(key) !== 'local') {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.startCupRound(dk, matchId, round, claim);
        void syncServerClock(res.serverNow);
        return res;
      } catch (err) {
        if (activeCupBackend.get(key) === 'server' || !isCupFallbackError(err, rm)) throw err;
      }
    }
    return localStore.startCupRound(matchId, round, dk);
  },

  async finishCupRound(body: {
    dayKey: string;
    matchId: string;
    round: number;
    keyLog: KeyLogEntry[];
    falseStarted: boolean;
    timedOut: boolean;
    practiceGuideUsed?: boolean;
  }): Promise<{
    finished: boolean;
    session: CupStartMatchResponse;
    finishResponse?: CupFinishMatchResponse | undefined;
    serverNow: number;
  }> {
    const key = `${body.dayKey}:${body.matchId}`;
    if (isRemoteMultiplayerConfigured() && activeCupBackend.get(key) !== 'local') {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.finishCupRound(body, claim);
        void syncServerClock(res.serverNow);
        if (res.finished && res.finishResponse) {
          activeCupBackend.delete(key);
          if (lastStartedRemoteCupSession?.matchId === body.matchId) {
            lastStartedRemoteCupSession = null;
          }
          const bestSplit = (res.session.roundResults ?? [])
            .map((rr) => rr.playerTimeMs)
            .filter((t): t is number => typeof t === 'number' && Number.isFinite(t) && t > 0)
            .sort((a, b) => a - b)[0] ?? null;
          localStore.recordRemoteCupOutcome({
            dayKey: body.dayKey,
            matchId: body.matchId,
            roundLabel: res.finishResponse.match.roundLabel,
            seriesWon: Boolean(res.finishResponse.seriesWon),
            isChampion: res.finishResponse.isChampion,
            opponentName: res.session.opponent.username,
            bestSplitMs: bestSplit,
            cup: res.finishResponse.cup,
          });
        }
        return res;
      } catch (err) {
        if (activeCupBackend.get(key) === 'server' || !isCupFallbackError(err, rm)) throw err;
      }
    }
    const localRes = await localStore.finishCupRound(body);
    if (localRes.finished) activeCupBackend.delete(key);
    return localRes;
  },

  async abandonCupMatch(matchId?: string, dayKey?: string): Promise<{ ok: boolean }> {
    const dk = dayKey ?? lastStartedRemoteCupSession?.dayKey ?? getUtcDayKey();
    const targetMatchId = matchId ?? lastStartedRemoteCupSession?.matchId;
    const key = targetMatchId ? `${dk}:${targetMatchId}` : null;
    if (
      isRemoteMultiplayerConfigured() &&
      (!key || activeCupBackend.get(key) === 'server') &&
      (targetMatchId || lastStartedRemoteCupSession)
    ) {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.abandonCupMatch(dk, targetMatchId, claim);
        if (key) activeCupBackend.delete(key);
        if (!targetMatchId || lastStartedRemoteCupSession?.matchId === targetMatchId) {
          lastStartedRemoteCupSession = null;
        }
        return res;
      } catch (err) {
        if (key && activeCupBackend.get(key) === 'server') throw err;
        if (!isCupFallbackError(err, rm)) throw err;
      }
    }
    if (key) activeCupBackend.delete(key);
    if (!targetMatchId || lastStartedRemoteCupSession?.matchId === targetMatchId) {
      lastStartedRemoteCupSession = null;
    }
    return localStore.abandonCupMatch(targetMatchId);
  },

  async getCupWatch(
    matchId: string,
    dayKey?: string
  ): Promise<{ ok: true; match: CupMatch; champion: CupParticipant | null; serverNow: number }> {
    const dk = dayKey ?? getUtcDayKey();
    if (isRemoteMultiplayerConfigured()) {
      let rm: RemoteMultiplayerModule | null = null;
      try {
        rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.getCupWatch(dk, matchId, claim);
        void syncServerClock(res.serverNow);
        return res;
      } catch (err) {
        if (!isCupFallbackError(err, rm)) throw err;
      }
    }
    return localStore.getCupWatch(matchId, dk);
  },

  isLiveMultiplayerActive,

  isMatchRealtimeConnected(matchId: string): boolean {
    return isRemoteMatchId(matchId) && Boolean(cachedRemote?.isMatchSocketConnected(matchId));
  },

  subscribeRoom(code: string, handlers: RoomSubscriptionHandlers): () => void {
    if (!isLiveMultiplayerActive()) return () => undefined;
    const claim = localStore.getLocalPlayerClaim();
    const wrappedHandlers: RoomSubscriptionHandlers = {
      onMatched: (match, serverNow) => {
        void syncServerClock(serverNow);
        handlers.onMatched(match, serverNow);
      },
    };
    if (cachedRemote) {
      return cachedRemote.subscribeRemoteRoom(code, claim, wrappedHandlers);
    }
    let disposed = false;
    let unsub: (() => void) | null = null;
    void getRemoteMultiplayer()
      .then((rm) => {
        if (!disposed) {
          unsub = rm.subscribeRemoteRoom(code, claim, wrappedHandlers);
        }
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      unsub?.();
    };
  },

  subscribeMatch(matchId: string, handlers: MatchSubscriptionHandlers): () => void {
    if (!isRemoteMultiplayerConfigured() || !isRemoteMatchId(matchId)) {
      return () => undefined;
    }
    const claim = localStore.getLocalPlayerClaim();
    const wrappedHandlers: MatchSubscriptionHandlers = {
      onMatch: (match, serverNow) => {
        handleMatchSideEffects(match, serverNow);
        handlers.onMatch?.(match, serverNow);
      },
      onProgress: handlers.onProgress,
      onEmote: handlers.onEmote,
      onRematch: (rematchMatch, parentMatch, serverNow) => {
        handleMatchSideEffects(parentMatch, serverNow);
        handlers.onRematch?.(rematchMatch, parentMatch, serverNow);
      },
    };
    if (cachedRemote) {
      return cachedRemote.subscribeRemoteMatch(matchId, claim, wrappedHandlers);
    }
    let disposed = false;
    let unsub: (() => void) | null = null;
    void getRemoteMultiplayer()
      .then((rm) => {
        if (!disposed) {
          unsub = rm.subscribeRemoteMatch(matchId, claim, wrappedHandlers);
        }
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      unsub?.();
    };
  },

  async joinQueue(
    queue: QueueType,
    opts?: { away?: boolean | undefined }
  ): Promise<QueueStatusResponse> {
    activeQueueKind = queue;
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.joinQueue(queue, opts);
    }
    let rm: RemoteMultiplayerModule | null = null;
    try {
      rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const res = await rm.remoteMultiplayer.joinQueue(queue, claim, opts);
      serverReachable = true;
      if (res.match) handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (rm && err instanceof rm.RemoteNetworkError) {
        serverReachable = false;
        showToast('Multiplayer server unreachable — matching with Smart Bot locally.');
        return localStore.joinQueue(queue, opts);
      }
      throw err;
    }
  },

  async getQueueStatus(opts?: { away?: boolean | undefined }): Promise<QueueStatusResponse> {
    if (!isRemoteMultiplayerConfigured() || !serverReachable) {
      return localStore.getQueueStatus(opts);
    }
    let rm: RemoteMultiplayerModule | null = null;
    try {
      rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const res = await rm.remoteMultiplayer.getQueueStatus(claim, opts);
      if (res.match) handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (rm && err instanceof rm.RemoteNetworkError) {
        serverReachable = false;
        return localStore.getQueueStatus(opts);
      }
      throw err;
    }
  },

  leaveQueueKeepalive(): void {
    void localStore.leaveQueue().catch(() => undefined);
    if (isRemoteMultiplayerConfigured() && serverReachable && cachedRemote) {
      cachedRemote.remoteMultiplayer.leaveQueueKeepalive();
    }
  },

  async acceptBotMatch(): Promise<{ match: MatchState }> {
    if (!isRemoteMultiplayerConfigured() || !serverReachable) {
      return localStore.acceptBotMatch();
    }
    let rm: RemoteMultiplayerModule | null = null;
    try {
      rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const res = await rm.remoteMultiplayer.acceptBotMatch(activeQueueKind, claim);
      handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (rm && err instanceof rm.RemoteNetworkError) {
        serverReachable = false;
        return localStore.acceptBotMatch();
      }
      throw err;
    }
  },

  async leaveQueue(): Promise<{ ok: boolean }> {
    if (!isRemoteMultiplayerConfigured() || !serverReachable) {
      return localStore.leaveQueue();
    }
    try {
      const rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      return await rm.remoteMultiplayer.leaveQueue(claim);
    } catch {
      return localStore.leaveQueue();
    }
  },

  async createRoom(body: FriendRoomCreateRequest): Promise<FriendRoom> {
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.createRoom(body);
    }
    let rm: RemoteMultiplayerModule | null = null;
    try {
      rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const room = await rm.remoteMultiplayer.createRoom(body, claim);
      serverReachable = true;
      return room;
    } catch (err) {
      if (rm && err instanceof rm.RemoteNetworkError) {
        serverReachable = false;
        showToast('Multiplayer server offline — opened local ghost room instead.');
        return localStore.createRoom(body);
      }
      throw err;
    }
  },

  async getRoomStatus(
    code: string
  ): Promise<{ room: FriendRoom | null; match: MatchState | null }> {
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.getRoomStatus(code);
    }
    let rm: RemoteMultiplayerModule | null = null;
    try {
      rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const res = await rm.remoteMultiplayer.getRoomStatus(code, claim);
      serverReachable = true;
      if (res.match) handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (rm && err instanceof rm.RemoteNetworkError) {
        serverReachable = false;
        return localStore.getRoomStatus(code);
      }
      throw err;
    }
  },

  async joinRoom(code: string): Promise<{ match: MatchState }> {
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.joinRoom(code);
    }
    let rm: RemoteMultiplayerModule | null = null;
    try {
      rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const res = await rm.remoteMultiplayer.joinRoom(code, claim);
      serverReachable = true;
      handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (rm && err instanceof rm.RemoteNetworkError) {
        serverReachable = false;
        throw new Error(
          'Could not reach multiplayer server — check your internet connection or race a Friend Ghost.',
          { cause: err }
        );
      }
      throw err;
    }
  },

  async leaveRoom(code: string): Promise<{ ok: boolean }> {
    await localStore.leaveRoom(code);
    if (!isRemoteMultiplayerConfigured() || !serverReachable) {
      return { ok: true };
    }
    try {
      const rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      return await rm.remoteMultiplayer.leaveRoom(code, claim);
    } catch {
      return { ok: true };
    }
  },

  async getMatchState(matchId: string): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.getMatchState(matchId);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.getMatchState(matchId, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async readyMatch(matchId: string): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.readyMatch(matchId);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.readyMatch(matchId, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async setMatchPresence(
    matchId: string,
    hidden: boolean
  ): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.setMatchPresence(matchId, hidden);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.setMatchPresence(matchId, hidden, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async sendProgress(matchId: string, index: number): Promise<{ ok: boolean }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.sendProgress(matchId, index);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    return rm.remoteMultiplayer.sendProgress(matchId, index, claim);
  },

  async sendHeartbeat(matchId: string): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.sendHeartbeat(matchId);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.sendHeartbeat(matchId, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async finishMatchRound(body: {
    matchId: string;
    round: number;
    keyLog: KeyLogEntry[];
    mistakes?: number;
    falseStarted: boolean;
    timedOut?: boolean;
    inputMode?: 'keyboard' | 'pointer' | 'mixed';
  }): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(body.matchId)) {
      return localStore.finishMatchRound(body);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.finishMatchRound(body, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async forfeitMatch(matchId: string): Promise<{ match: MatchState }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.forfeitMatch(matchId);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    const res = await rm.remoteMultiplayer.forfeitMatch(matchId, claim);
    handleMatchSideEffects(res.match);
    return res;
  },

  async sendEmote(matchId: string, emote: MatchEmote): Promise<{ ok: boolean }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.sendEmote(matchId, emote);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    return rm.remoteMultiplayer.sendEmote(matchId, emote, claim);
  },

  async requestRematch(
    matchId: string
  ): Promise<{ match: MatchState; rematchMatch: MatchState; rematchStarted: boolean }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.requestRematch(matchId);
    }
    const rm = await getRemoteMultiplayer();
    const claim = localStore.getLocalPlayerClaim();
    return rm.remoteMultiplayer.requestRematch(matchId, claim);
  },

  async getLivePulse(_dayKey?: string): Promise<LivePulseData | null> {
    return null;
  },

  async saveRoomGhost(body: {
    code: string;
    timeMs: number;
    keyLog: KeyLogEntry[];
    letterCount?: number;
  }): Promise<{ ok: true; room: FriendRoom; ghost: GhostRun }> {
    const localRes = await localStore.saveRoomGhost(body);
    if (!isRemoteMultiplayerConfigured()) return localRes;
    try {
      const rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const offsetsMs = extractOffsetsFromKeyLog(body.keyLog);
      const remoteRes = await rm.remoteMultiplayer.saveRoomGhost(
        body.code,
        { timeMs: body.timeMs, offsetsMs, username: claim.username },
        claim
      );
      serverReachable = true;
      return remoteRes;
    } catch {
      return localRes;
    }
  },

  async getRoomGhostMatch(body: {
    code?: string | undefined;
    opponentUserId?: string | undefined;
    opponentUsername?: string | undefined;
    opponentAvatarUrl?: string | null | undefined;
    sequenceMode?: SequenceMode | undefined;
  }): Promise<{
    ghost: GhostRun;
    hasRealGhost: boolean;
    taunts?: FriendTauntConfig | undefined;
  }> {
    if (isRemoteMultiplayerConfigured() && body.code) {
      try {
        const rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const res = await rm.remoteMultiplayer.getRoomStatus(body.code, claim);
        serverReachable = true;
        const room = res?.room;
        if (room) {
          const candidates = [room.hostGhost, room.guestGhost].filter(
            (g): g is GhostRun => Boolean(g && g.offsetsMs.length >= 5)
          );
          const opponentGhost =
            candidates.find((g) => g.userId !== claim.userId) ?? candidates[0];
          if (opponentGhost) {
            return {
              ghost: opponentGhost,
              hasRealGhost: true,
              taunts: room.taunts,
            };
          }
          if (room.taunts) {
            const fallback = await localStore.getRoomGhostMatch(body);
            return { ...fallback, taunts: room.taunts };
          }
        }
      } catch {
        // Fallback cleanly to localStore
      }
    }
    return localStore.getRoomGhostMatch(body);
  },

  async getCustomChallenge(id: string): Promise<{ view: CustomChallengeView }> {
    const remote = await fetchAndHydrateRemoteCustomChallenge(id);
    if (remote) return { view: remote.view };
    return localStore.getCustomChallenge(id);
  },

  async getCustomChallengeByCode(code: string): Promise<{ view: CustomChallengeView }> {
    const remote = await fetchAndHydrateRemoteCustomChallenge(code);
    if (remote) return { view: remote.view };
    return localStore.getCustomChallengeByCode(code);
  },

  async getMyChallenges(): Promise<MyChallengesResponse> {
    await hydrateMyCustomChallengesBestEffort();
    return localStore.getMyChallenges();
  },

  async createCustomChallenge(body: {
    mode: CustomChallengeMode;
    ruleId: CustomChallengeRuleId;
    limitSec?: number | null | undefined;
    customLetters?: string | undefined;
    customTitle?: string | null | undefined;
    customDescription?: string | null | undefined;
    playerLimit: number | null;
    playerNoLimit: boolean;
    durationValue: number | null;
    durationUnit: CustomChallengeDurationUnit;
    durationNoLimit: boolean;
    approveJoiners: boolean;
    taunts?: FriendTauntConfig | undefined;
    recordedGhost?: CustomChallengeRecordedGhost | undefined;
  }): Promise<{ view: CustomChallengeView; challengeId: string }> {
    const res = await localStore.createCustomChallenge(body);
    await syncCustomChallengeToServerBestEffort(res.challengeId);
    return res;
  },

  async confirmCustomHostGhost(body: {
    challengeId: string;
    ghost: CustomChallengeRecordedGhost;
  }): Promise<{ view: CustomChallengeView }> {
    const res = await localStore.confirmCustomHostGhost(body);
    const syncedView = await syncCustomChallengeToServerBestEffort(body.challengeId, {
      mergeRemoteEntries: true,
    });
    return syncedView ? { view: syncedView } : res;
  },

  async editCustomChallenge(body: {
    challengeId: string;
    customTitle?: string | null | undefined;
    customDescription?: string | null | undefined;
    mode: CustomChallengeMode;
    ruleId: CustomChallengeRuleId;
    limitSec?: number | null | undefined;
    customLetters?: string | undefined;
    playerLimit: number | null;
    playerNoLimit: boolean;
    durationValue: number | null;
    durationUnit: CustomChallengeDurationUnit;
    durationNoLimit: boolean;
    updateDuration?: boolean | undefined;
    approveJoiners: boolean;
    taunts?: FriendTauntConfig | undefined;
    confirmBoardReset?: boolean | undefined;
  }): Promise<{
    view: CustomChallengeView;
    challengeId: string;
    boardReset: boolean;
    needsHostSetupRun: boolean;
    reopened: boolean;
  }> {
    const res = await localStore.editCustomChallenge(body);
    const syncedView = await syncCustomChallengeToServerBestEffort(res.challengeId, {
      mergeRemoteEntries: !res.boardReset,
    });
    return syncedView ? { ...res, view: syncedView } : res;
  },

  async closeCustomChallenge(challengeId: string): Promise<{ view: CustomChallengeView }> {
    const res = await localStore.closeCustomChallenge(challengeId);
    const syncedView = await syncCustomChallengeToServerBestEffort(challengeId, {
      mergeRemoteEntries: true,
    });
    return syncedView ? { view: syncedView } : res;
  },

  async startLiveCustomChallenge(challengeId: string): Promise<{ view: CustomChallengeView }> {
    const res = await localStore.startLiveCustomChallenge(challengeId);
    if (isRemoteMultiplayerConfigured()) {
      try {
        const challenge = localStore.getStoredCustomChallengeRaw(challengeId);
        if (challenge) {
          const rm = await getRemoteMultiplayer();
          const claim = localStore.getLocalPlayerClaim();
          const remoteRoom = await rm.remoteMultiplayer.createRoom(
            {
              sequenceMode: 'classic',
              seriesFormat: 3,
              ...(challenge.taunts ? { taunts: challenge.taunts } : {}),
              customRule: {
                challengeId: challenge.id,
                ruleLabel: challenge.ruleLabel,
                sequence: challenge.sequence,
                limitMs: challenge.limitMs,
                clickOnly: challenge.clickOnly,
                suddenDeath: challenge.suddenDeath,
                blackoutImmediate: challenge.blackoutImmediate,
                mirrored: challenge.mirrored,
              },
            },
            claim
          );
          serverReachable = true;
          if (remoteRoom?.code) {
            const withRoom = { ...challenge, liveRoomCode: remoteRoom.code };
            localStore.hydrateCustomChallengeFromServer(withRoom);
          }
        }
      } catch {
        // Fallback preserves local live-racing state
      }
    }
    const syncedView = await syncCustomChallengeToServerBestEffort(challengeId, {
      mergeRemoteEntries: true,
    });
    return syncedView ? { view: syncedView } : res;
  },

  async publishCustomChallengePost(body: {
    challengeId: string;
    allowRunAsUser?: boolean | undefined;
  }): Promise<{
    postedAs: 'USER' | 'APP' | 'LINK_FALLBACK';
    postId: string | null;
    postUrl: string | null;
    authorName?: string | null | undefined;
    view: CustomChallengeView;
  }> {
    const res = await localStore.publishCustomChallengePost(body);
    const syncedView = await syncCustomChallengeToServerBestEffort(body.challengeId, {
      mergeRemoteEntries: true,
    });
    return syncedView ? { ...res, view: syncedView } : res;
  },

  async joinCustomChallenge(challengeId: string): Promise<{
    joinStatus: 'approved' | 'pending';
    view: CustomChallengeView;
  }> {
    if (isRemoteMultiplayerConfigured()) {
      await fetchAndHydrateRemoteCustomChallenge(challengeId);
    }
    const res = await localStore.joinCustomChallenge(challengeId);
    if (!isRemoteMultiplayerConfigured()) return res;
    try {
      const rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();
      const raw = localStore.getStoredCustomChallengeRaw(challengeId);
      const participant = raw?.participants?.[claim.userId];
      if (participant) {
        const synced = await rm.remoteMultiplayer.syncCustomChallengeAttempt(
          challengeId,
          { participant },
          claim
        );
        serverReachable = true;
        if (synced?.challenge) {
          return {
            joinStatus: res.joinStatus,
            view: localStore.hydrateCustomChallengeFromServer(synced.challenge),
          };
        }
      }
    } catch {
      // Offline / validation fallback preserves local join
    }
    return res;
  },

  async decideCustomChallenge(body: {
    challengeId: string;
    targetUserId: string;
    decision: 'approve' | 'decline';
  }): Promise<{ view: CustomChallengeView }> {
    const res = await localStore.decideCustomChallenge(body);
    const syncedView = await syncCustomChallengeToServerBestEffort(body.challengeId, {
      mergeRemoteEntries: true,
    });
    return syncedView ? { view: syncedView } : res;
  },

  async requestLiveCustomChallenge(
    challengeId: string
  ): Promise<{ roomCode: string; view: CustomChallengeView }> {
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.requestLiveCustomChallenge(challengeId);
    }
    try {
      const challenge =
        localStore.getStoredCustomChallengeRaw(challengeId) ??
        (await fetchAndHydrateRemoteCustomChallenge(challengeId))?.challenge;
      if (challenge) {
        if (challenge.liveRoomCode) {
          const rm = await getRemoteMultiplayer();
          const claim = localStore.getLocalPlayerClaim();
          try {
            const status = await rm.remoteMultiplayer.getRoomStatus(challenge.liveRoomCode, claim);
            if (status?.room && !status.room.matchId && status.room.host.userId !== claim.userId) {
              const { view } = await localStore.getCustomChallenge(challenge.id);
              return { roomCode: status.room.code, view };
            }
          } catch {
            // Room expired; allocate a fresh live custom room below
          }
        }
        const rm = await getRemoteMultiplayer();
        const claim = localStore.getLocalPlayerClaim();
        const remoteRoom = await rm.remoteMultiplayer.createRoom(
          {
            sequenceMode: 'classic',
            seriesFormat: 3,
            ...(challenge.taunts ? { taunts: challenge.taunts } : {}),
            customRule: {
              challengeId: challenge.id,
              ruleLabel: challenge.ruleLabel,
              sequence: challenge.sequence,
              limitMs: challenge.limitMs,
              clickOnly: challenge.clickOnly,
              suddenDeath: challenge.suddenDeath,
              blackoutImmediate: challenge.blackoutImmediate,
              mirrored: challenge.mirrored,
            },
          },
          claim
        );
        serverReachable = true;
        if (remoteRoom?.code) {
          const updated: CustomChallenge = { ...challenge, liveRoomCode: remoteRoom.code };
          let view = localStore.hydrateCustomChallengeFromServer(updated);
          try {
            const synced = await rm.remoteMultiplayer.syncCustomChallengeAttempt(
              challenge.id,
              { liveRoomCode: remoteRoom.code },
              claim
            );
            if (synced?.challenge) {
              view = localStore.hydrateCustomChallengeFromServer(synced.challenge);
            }
          } catch {
            // Keep local room code even if challenge attempt sync fails
          }
          return { roomCode: remoteRoom.code, view };
        }
      }
    } catch {
      // Fall back to local room result
    }
    return localStore.requestLiveCustomChallenge(challengeId);
  },

  async createBeatChallenge(
    beat: BeatChallengePayload
  ): Promise<{ code: string; beat: BeatChallengePayload } | null> {
    if (!isRemoteMultiplayerConfigured()) return null;
    try {
      const rm = await getRemoteMultiplayer();
      return await rm.remoteMultiplayer.createBeatChallenge(beat);
    } catch {
      return null;
    }
  },

  async fetchBeatChallenge(
    code: string
  ): Promise<{ code: string; beat: BeatChallengePayload } | null> {
    if (!isRemoteMultiplayerConfigured()) return null;
    try {
      const rm = await getRemoteMultiplayer();
      return await rm.remoteMultiplayer.fetchBeatChallenge(code);
    } catch {
      return null;
    }
  },

  async finishCustomChallenge(body: {
    raceId: string;
    keyLog: KeyLogEntry[];
    mistakes: number;
    falseStarted: boolean;
    timedOut?: boolean;
    inputMode?: RaceInputMode;
    deferHostLock?: boolean | undefined;
  }): Promise<{
    accepted: boolean;
    reason?: string | undefined;
    isHostSetup: boolean;
    isHostReplay?: boolean | undefined;
    hostReclaimedCrown?: boolean | undefined;
    tookLead?: boolean | undefined;
    timeMs: number | null;
    completed: boolean;
    passed: boolean;
    beatHost: boolean;
    deadAtLetter: string | null;
    reachedIndex: number;
    totalLetters: number;
    accuracyPct: number;
    proposedHostGhost?: CustomChallengeRecordedGhost | undefined;
    view: CustomChallengeView;
  }> {
    const res = await localStore.finishCustomChallenge(body);
    if (body.deferHostLock && res.isHostSetup) return res;
    if (!isRemoteMultiplayerConfigured()) return res;

    const challengeId = res.view.challenge.id;
    const raw = localStore.getStoredCustomChallengeRaw(challengeId);
    if (!raw) return res;

    try {
      const rm = await getRemoteMultiplayer();
      const claim = localStore.getLocalPlayerClaim();

      if (raw.hostUserId === claim.userId && (res.isHostSetup || res.isHostReplay) && res.passed) {
        const syncedView = await syncCustomChallengeToServerBestEffort(challengeId, {
          mergeRemoteEntries: true,
        });
        return syncedView ? { ...res, view: syncedView } : res;
      }

      if (res.accepted) {
        const entry = raw.entries.find((e) => e.userId === claim.userId);
        const participant = raw.participants[claim.userId];
        const canSendScoredEntry = Boolean(res.passed && res.timeMs !== null && entry);
        if (canSendScoredEntry || participant) {
          const synced = await rm.remoteMultiplayer.syncCustomChallengeAttempt(
            challengeId,
            {
              ...(canSendScoredEntry && entry ? { entry } : {}),
              ...(participant ? { participant } : {}),
              ...(canSendScoredEntry ? { keyLog: body.keyLog } : {}),
              ...(body.inputMode ? { inputMode: body.inputMode } : {}),
              falseStarted: body.falseStarted,
            },
            claim
          );
          serverReachable = true;
          if (synced?.challenge) {
            return {
              ...res,
              view: localStore.hydrateCustomChallengeFromServer(synced.challenge),
            };
          }
        }
      }
    } catch {
      // Best-effort server sync; keep local result
    }
    return res;
  },

  async saveCrossDeviceSync(
    _settings?: Partial<GameSettings>
  ): Promise<{ ok: boolean; syncCode?: string; updatedAt?: number; error?: string }> {
    return { ok: false, error: 'Cross-device backup is disabled in OpenGame builds.' };
  },

  async restoreCrossDeviceSync(_syncCode: string): Promise<{
    ok: boolean;
    profile?: PlayerProfile;
    settings?: Partial<GameSettings>;
    error?: string;
  }> {
    return { ok: false, error: 'Cross-device restore is disabled in OpenGame builds.' };
  },

  trackFunnelEvent(_event: string): void {
    // Analytics events go through opengameBridge trackOpenGameEvent
  },
};
