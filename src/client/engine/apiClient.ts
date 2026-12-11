import type {
  FriendRoom,
  FriendRoomCreateRequest,
  GameSettings,
  KeyLogEntry,
  LivePulseData,
  MatchEmote,
  MatchState,
  PlayerProfile,
  QueueStatusResponse,
  QueueType,
} from '../../shared/types';
import { showToast } from '../utils/toast';
import { localStore, setLocalClockOffsetMs } from './localStore';
import type {
  MatchSubscriptionHandlers,
  RoomSubscriptionHandlers,
} from './remoteMultiplayer';

type RemoteMultiplayerModule = typeof import('./remoteMultiplayer');

const RAW_ENV_URL =
  typeof import.meta !== 'undefined' &&
  typeof (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_MULTIPLAYER_URL ===
    'string'
    ? (import.meta as { env?: Record<string, string | undefined> }).env!.VITE_MULTIPLAYER_URL!
    : '';

function isRemoteMultiplayerConfigured(): boolean {
  const trimmed = RAW_ENV_URL.trim().replace(/\/+$/, '');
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
export const apiClient = {
  ...localStore,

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
