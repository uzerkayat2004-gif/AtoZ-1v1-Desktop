import type {
  FriendRoom,
  FriendRoomCreateRequest,
  KeyLogEntry,
  MatchEmote,
  MatchState,
  QueueStatusResponse,
  QueueType,
} from '../../shared/types';
import { showToast } from '../utils/toast';
import { localStore } from './localStore';
import {
  RemoteNetworkError,
  isMatchSocketConnected,
  isRemoteMatchId,
  isRemoteMultiplayerConfigured,
  remoteMultiplayer,
  subscribeRemoteMatch,
  subscribeRemoteRoom,
  type MatchSubscriptionHandlers,
  type RoomSubscriptionHandlers,
} from './remoteMultiplayer';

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
    return isRemoteMatchId(matchId) && isMatchSocketConnected(matchId);
  },

  subscribeRoom(code: string, handlers: RoomSubscriptionHandlers): () => void {
    if (!isLiveMultiplayerActive()) return () => undefined;
    const claim = localStore.getLocalPlayerClaim();
    return subscribeRemoteRoom(code, claim, {
      onMatched: (match, serverNow) => {
        void syncServerClock(serverNow);
        handlers.onMatched(match, serverNow);
      },
    });
  },

  subscribeMatch(matchId: string, handlers: MatchSubscriptionHandlers): () => void {
    if (!isRemoteMultiplayerConfigured() || !isRemoteMatchId(matchId)) {
      return () => undefined;
    }
    const claim = localStore.getLocalPlayerClaim();
    return subscribeRemoteMatch(matchId, claim, {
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
    });
  },

  async joinQueue(
    queue: QueueType,
    opts?: { away?: boolean | undefined }
  ): Promise<QueueStatusResponse> {
    activeQueueKind = queue;
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.joinQueue(queue, opts);
    }
    try {
      const claim = localStore.getLocalPlayerClaim();
      const res = await remoteMultiplayer.joinQueue(queue, claim, opts);
      serverReachable = true;
      if (res.match) handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (err instanceof RemoteNetworkError) {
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
    try {
      const claim = localStore.getLocalPlayerClaim();
      const res = await remoteMultiplayer.getQueueStatus(claim, opts);
      if (res.match) handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (err instanceof RemoteNetworkError) {
        serverReachable = false;
        return localStore.getQueueStatus(opts);
      }
      throw err;
    }
  },

  leaveQueueKeepalive(): void {
    void localStore.leaveQueue().catch(() => undefined);
    if (isRemoteMultiplayerConfigured() && serverReachable) {
      remoteMultiplayer.leaveQueueKeepalive();
    }
  },

  async acceptBotMatch(): Promise<{ match: MatchState }> {
    if (!isRemoteMultiplayerConfigured() || !serverReachable) {
      return localStore.acceptBotMatch();
    }
    try {
      const claim = localStore.getLocalPlayerClaim();
      const res = await remoteMultiplayer.acceptBotMatch(activeQueueKind, claim);
      handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (err instanceof RemoteNetworkError) {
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
      const claim = localStore.getLocalPlayerClaim();
      return await remoteMultiplayer.leaveQueue(claim);
    } catch {
      return localStore.leaveQueue();
    }
  },

  async createRoom(body: FriendRoomCreateRequest): Promise<FriendRoom> {
    if (!isRemoteMultiplayerConfigured()) {
      return localStore.createRoom(body);
    }
    try {
      const claim = localStore.getLocalPlayerClaim();
      const room = await remoteMultiplayer.createRoom(body, claim);
      serverReachable = true;
      return room;
    } catch (err) {
      if (err instanceof RemoteNetworkError) {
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
    try {
      const claim = localStore.getLocalPlayerClaim();
      const res = await remoteMultiplayer.getRoomStatus(code, claim);
      serverReachable = true;
      if (res.match) handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (err instanceof RemoteNetworkError) {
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
    try {
      const claim = localStore.getLocalPlayerClaim();
      const res = await remoteMultiplayer.joinRoom(code, claim);
      serverReachable = true;
      handleMatchSideEffects(res.match);
      return res;
    } catch (err) {
      if (err instanceof RemoteNetworkError) {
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
      const claim = localStore.getLocalPlayerClaim();
      return await remoteMultiplayer.leaveRoom(code, claim);
    } catch {
      return { ok: true };
    }
  },

  async getMatchState(matchId: string): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.getMatchState(matchId);
    }
    const claim = localStore.getLocalPlayerClaim();
    const res = await remoteMultiplayer.getMatchState(matchId, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async readyMatch(matchId: string): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.readyMatch(matchId);
    }
    const claim = localStore.getLocalPlayerClaim();
    const res = await remoteMultiplayer.readyMatch(matchId, claim);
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
    const claim = localStore.getLocalPlayerClaim();
    const res = await remoteMultiplayer.setMatchPresence(matchId, hidden, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async sendProgress(matchId: string, index: number): Promise<{ ok: boolean }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.sendProgress(matchId, index);
    }
    const claim = localStore.getLocalPlayerClaim();
    return remoteMultiplayer.sendProgress(matchId, index, claim);
  },

  async sendHeartbeat(matchId: string): Promise<{ match: MatchState; serverNow: number }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.sendHeartbeat(matchId);
    }
    const claim = localStore.getLocalPlayerClaim();
    const res = await remoteMultiplayer.sendHeartbeat(matchId, claim);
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
    const claim = localStore.getLocalPlayerClaim();
    const res = await remoteMultiplayer.finishMatchRound(body, claim);
    handleMatchSideEffects(res.match, res.serverNow);
    return res;
  },

  async forfeitMatch(matchId: string): Promise<{ match: MatchState }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.forfeitMatch(matchId);
    }
    const claim = localStore.getLocalPlayerClaim();
    const res = await remoteMultiplayer.forfeitMatch(matchId, claim);
    handleMatchSideEffects(res.match);
    return res;
  },

  async sendEmote(matchId: string, emote: MatchEmote): Promise<{ ok: boolean }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.sendEmote(matchId, emote);
    }
    const claim = localStore.getLocalPlayerClaim();
    return remoteMultiplayer.sendEmote(matchId, emote, claim);
  },

  async requestRematch(
    matchId: string
  ): Promise<{ match: MatchState; rematchMatch: MatchState; rematchStarted: boolean }> {
    if (!isRemoteMatchId(matchId)) {
      return localStore.requestRematch(matchId);
    }
    const claim = localStore.getLocalPlayerClaim();
    return remoteMultiplayer.requestRematch(matchId, claim);
  },
};
