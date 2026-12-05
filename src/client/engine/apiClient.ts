import { localStore } from './localStore';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let serverClockOffsetMs = 0;

export async function syncServerClock(serverNowMs?: number): Promise<void> {
  if (typeof serverNowMs === 'number' && Number.isFinite(serverNowMs)) {
    serverClockOffsetMs = serverNowMs - Date.now();
  }
}

export function getServerNowMs(): number {
  return Date.now() + serverClockOffsetMs;
}

/**
 * Standalone client API adapter backed by OpenGame SDK + local persistence (`localStore`).
 * Step 5 will plug optional remote WebSocket / Worker transport into matchmaking & friend rooms.
 */
export const apiClient = localStore;
