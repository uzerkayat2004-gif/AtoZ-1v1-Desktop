import { LIVE_MATCH_CONFIG } from './config';

export const BOT_READY_DELAY_MIN_MS = 900;
export const BOT_READY_DELAY_MAX_MS = 2200;

export function pickBotReadyDelayMs(rngValue: number = Math.random()): number {
  const clamped = Number.isFinite(rngValue)
    ? Math.min(0.999999, Math.max(0, rngValue))
    : 0.5;
  return Math.round(
    BOT_READY_DELAY_MIN_MS + clamped * (BOT_READY_DELAY_MAX_MS - BOT_READY_DELAY_MIN_MS)
  );
}

export type ReadyMatchPhase =
  | 'ready-check'
  | 'countdown'
  | 'racing'
  | 'round-over'
  | 'finished'
  | 'cancelled';

export type ReadyCountdownState = {
  status: ReadyMatchPhase;
  playerIds: readonly [string, string];
  readyBy: Record<string, boolean>;
  botReadyAtByUser?: Record<string, number> | undefined;
  readyDeadlineAt: number;
  roundStartAt: number;
  cancelReason?: string | undefined;
};

export function createInitialReadyState(params: {
  playerIds: readonly [string, string];
  botUserIds?: readonly string[] | undefined;
  nowMs: number;
  readyTimeoutMs?: number | undefined;
}): ReadyCountdownState {
  const timeoutMs = params.readyTimeoutMs ?? LIVE_MATCH_CONFIG.readyTimeoutMs;
  const botSet = new Set(params.botUserIds ?? []);
  const readyBy: Record<string, boolean> = {};
  for (const uid of params.playerIds) {
    readyBy[uid] = botSet.has(uid);
  }

  return {
    status: 'ready-check',
    playerIds: params.playerIds,
    readyBy,
    readyDeadlineAt: params.nowMs + timeoutMs,
    roundStartAt: 0,
  };
}

/**
 * Starts a 30-second inter-round break between rounds of multi-round matches.
 * Both humans and bots start unready; bots click Ready after a short random delay,
 * and break expiry starts the next round automatically.
 */
export function createInterRoundBreakState(params: {
  playerIds: readonly [string, string];
  botUserIds?: readonly string[] | undefined;
  nowMs: number;
  breakDurationMs?: number | undefined;
  botReadyDelayMs?: number | undefined;
}): ReadyCountdownState {
  const breakMs = params.breakDurationMs ?? LIVE_MATCH_CONFIG.interRoundBreakMs;
  const botSet = new Set(params.botUserIds ?? []);
  const readyBy: Record<string, boolean> = {};
  const botReadyAtByUser: Record<string, number> = {};
  for (const uid of params.playerIds) {
    readyBy[uid] = false;
    if (botSet.has(uid)) {
      const delay = params.botReadyDelayMs ?? pickBotReadyDelayMs();
      botReadyAtByUser[uid] = params.nowMs + Math.max(0, delay);
    }
  }

  return {
    status: 'round-over',
    playerIds: params.playerIds,
    readyBy,
    ...(Object.keys(botReadyAtByUser).length > 0 ? { botReadyAtByUser } : {}),
    readyDeadlineAt: params.nowMs + breakMs,
    roundStartAt: 0,
  };
}

function applyElapsedBotReady(
  state: ReadyCountdownState,
  nowMs: number
): Record<string, boolean> {
  const bots = state.botReadyAtByUser;
  if (!bots) return state.readyBy;
  let updated: Record<string, boolean> | null = null;
  for (const [botId, readyAt] of Object.entries(bots)) {
    if (!state.readyBy[botId] && nowMs >= readyAt) {
      if (!updated) updated = { ...state.readyBy };
      updated[botId] = true;
    }
  }
  return updated ?? state.readyBy;
}

export function areAllPlayersReady(
  playerIds: readonly [string, string],
  readyBy: Readonly<Record<string, boolean>>
): boolean {
  return playerIds.every((uid) => Boolean(readyBy[uid]));
}

export function markPlayerReadyInState(params: {
  state: ReadyCountdownState;
  userId: string;
  nowMs: number;
  countdownMs?: number | undefined;
}): ReadyCountdownState {
  const { state, userId, nowMs } = params;
  if (state.status !== 'ready-check' && state.status !== 'round-over') {
    return state;
  }
  if (state.status === 'round-over' && state.roundStartAt > 0) {
    return state;
  }
  if (!state.playerIds.includes(userId)) {
    return state;
  }

  const cdMs = params.countdownMs ?? LIVE_MATCH_CONFIG.readyCountdownMs;
  const syncedReadyBy = applyElapsedBotReady(state, nowMs);

  if (nowMs >= state.readyDeadlineAt) {
    if (state.status === 'ready-check') {
      return {
        ...state,
        readyBy: syncedReadyBy,
        status: 'cancelled',
        cancelReason: 'ready-timeout',
      };
    }
    // Inter-round break: 30s elapsed -> start the 5-second countdown automatically
    return {
      ...state,
      status: 'countdown',
      readyBy: { ...syncedReadyBy, [userId]: true },
      roundStartAt: nowMs + cdMs,
    };
  }

  const nextReadyBy = { ...syncedReadyBy, [userId]: true };
  if (areAllPlayersReady(state.playerIds, nextReadyBy)) {
    return {
      ...state,
      status: 'countdown',
      readyBy: nextReadyBy,
      roundStartAt: nowMs + cdMs,
    };
  }

  return {
    ...state,
    readyBy: nextReadyBy,
  };
}

export function advanceReadyAndCountdownState(params: {
  state: ReadyCountdownState;
  nowMs: number;
  countdownMs?: number | undefined;
}): ReadyCountdownState {
  const { state, nowMs } = params;
  const breakCountdownMs = params.countdownMs ?? LIVE_MATCH_CONFIG.readyCountdownMs;
  const legacyCountdownMs = params.countdownMs ?? LIVE_MATCH_CONFIG.countdownMs;

  if (state.status === 'ready-check') {
    if (areAllPlayersReady(state.playerIds, state.readyBy)) {
      return {
        ...state,
        status: 'countdown',
        roundStartAt:
          state.roundStartAt > 0
            ? state.roundStartAt
            : nowMs + LIVE_MATCH_CONFIG.readyCountdownMs,
      };
    }
    if (nowMs >= state.readyDeadlineAt) {
      return {
        ...state,
        status: 'cancelled',
        cancelReason: 'ready-timeout',
      };
    }
    return state;
  }

  if (state.status === 'round-over') {
    const syncedReadyBy = applyElapsedBotReady(state, nowMs);
    if (state.roundStartAt > 0) {
      if (nowMs >= state.roundStartAt) {
        return { ...state, readyBy: syncedReadyBy, status: 'racing' };
      }
      if (nowMs >= state.roundStartAt - legacyCountdownMs) {
        return { ...state, readyBy: syncedReadyBy, status: 'countdown' };
      }
      return syncedReadyBy !== state.readyBy ? { ...state, readyBy: syncedReadyBy } : state;
    }

    if (
      areAllPlayersReady(state.playerIds, syncedReadyBy) ||
      nowMs >= state.readyDeadlineAt
    ) {
      return {
        ...state,
        readyBy: syncedReadyBy,
        status: 'countdown',
        roundStartAt: nowMs + breakCountdownMs,
      };
    }
    return syncedReadyBy !== state.readyBy ? { ...state, readyBy: syncedReadyBy } : state;
  }

  if (state.status === 'countdown' && state.roundStartAt > 0 && nowMs >= state.roundStartAt) {
    return { ...state, status: 'racing' };
  }

  return state;
}

export function getCountdownNumber(
  roundStartAt: number,
  nowMs: number,
  maxSeconds: number
): number {
  const remaining = roundStartAt - nowMs;
  if (remaining <= 0) return 0;
  return Math.min(maxSeconds, Math.max(1, Math.ceil(remaining / 1000)));
}

export type ForfeitResolution = {
  changed: boolean;
  status: ReadyMatchPhase;
  winnerUserId: string | null;
  reason?: string | undefined;
};

/**
 * Leaving during ready-check cancels cleanly; leaving once countdown or play starts counts as a loss.
 */
export function resolveForfeitState(params: {
  status: ReadyMatchPhase;
  playerIds: readonly [string, string];
  leavingUserId: string;
}): ForfeitResolution {
  const { status, playerIds, leavingUserId } = params;
  if (!playerIds.includes(leavingUserId) || status === 'finished' || status === 'cancelled') {
    return { changed: false, status, winnerUserId: null };
  }
  if (status === 'ready-check') {
    return {
      changed: true,
      status: 'cancelled',
      winnerUserId: null,
      reason: 'player-left-ready',
    };
  }
  const opponentId = playerIds.find((id) => id !== leavingUserId) ?? null;
  return {
    changed: true,
    status: 'finished',
    winnerUserId: opponentId,
    reason: 'player-forfeit',
  };
}
