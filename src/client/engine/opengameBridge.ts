import type { Environment, LeaderboardPage, Player, ScoreMeta } from '@opengamehq/sdk';

type OpenGameSdk = typeof import('@opengamehq/sdk');
type OpenGameClient = OpenGameSdk['og'];

export type OpenGameBoardKey = 'solo_sprint' | 'daily_solo';

export type OpenGameLifecycleHandlers = {
  onPlayerChange?: ((player: Player) => void) | undefined;
  onPauseChange?: ((paused: boolean) => void) | undefined;
  onHostMuteChange?: ((muted: boolean) => void) | undefined;
};

const LOCAL_MANIFEST_BOARDS = {
  leaderboards: [
    {
      key: 'solo_sprint',
      order: 'asc',
      label: 'Solo Sprint',
      scoreLabel: 'Time',
      format: 'duration_ms',
      min: 1500,
      max: 60000,
    },
    {
      key: 'daily_solo',
      order: 'asc',
      label: 'Daily Challenge',
      scoreLabel: 'Time',
      format: 'duration_ms',
      min: 1500,
      max: 120000,
    },
  ],
};

const FALLBACK_GUEST_PLAYER: Player = {
  id: null,
  handle: null,
  ogNumber: null,
  signedIn: false,
};

let cachedOg: OpenGameClient | null = null;
let sdkPromise: Promise<OpenGameClient> | null = null;
let initPromise: Promise<Environment> | null = null;
let readyCalled = false;
let lastEnv: Environment | null = null;

async function ensureOgSdk(): Promise<OpenGameClient> {
  if (cachedOg) return cachedOg;
  if (!sdkPromise) {
    sdkPromise = import('@opengamehq/sdk')
      .then((mod) => {
        cachedOg = mod.og;
        return mod.og;
      })
      .catch((err) => {
        sdkPromise = null;
        throw err;
      });
  }
  return sdkPromise;
}

export async function initOpenGame(): Promise<Environment> {
  if (!initPromise) {
    initPromise = ensureOgSdk()
      .then((og) =>
        og.init({
          manifest: LOCAL_MANIFEST_BOARDS,
        })
      )
      .then((env) => {
        lastEnv = env;
        return env;
      })
      .catch(() => {
        const fallback: Environment = {
          embedded: false,
          connected: false,
          preview: false,
          sdkVersion: '0.0.0',
          capabilities: [],
        };
        lastEnv = fallback;
        return fallback;
      });
  }
  return initPromise;
}

export function markOpenGameReady(): void {
  if (readyCalled) return;
  readyCalled = true;
  if (cachedOg) {
    try {
      cachedOg.ready();
    } catch {
      // Offline/standalone safety: never crash boot if SDK ready() throws.
    }
    return;
  }
  void ensureOgSdk()
    .then((og) => {
      og.ready();
    })
    .catch(() => undefined);
}

export function getOpenGameEnvironment(): Environment | null {
  return lastEnv;
}

export function canUseOpenGameLeaderboards(): boolean {
  try {
    return (
      Boolean(cachedOg?.capabilities.includes('leaderboards')) ||
      Boolean(lastEnv?.capabilities?.includes('leaderboards')) ||
      Boolean(lastEnv && !lastEnv.embedded)
    );
  } catch {
    return false;
  }
}

export function getCurrentOpenGamePlayer(): Player {
  return cachedOg?.player ?? FALLBACK_GUEST_PLAYER;
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'Player'): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^u\x2f+/i, '')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned.length > 0 ? cleaned : fallback;
}

export const OPENGAME_PUBLIC_PAGE_URL = 'https://opengame.io/g/j7xcpv5222';
export const OPENGAME_PUBLIC_HOST_LABEL = 'opengame.io/g/j7xcpv5222';

export function getCanonicalPublicOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    !/\.opengame\.gg$/i.test(window.location.hostname)
  ) {
    return `${window.location.origin}${window.location.pathname.replace(/\/+$/, '')}`;
  }
  return OPENGAME_PUBLIC_PAGE_URL;
}

export function getCanonicalPublicHostLabel(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.host &&
    !/\.opengame\.gg$/i.test(window.location.hostname)
  ) {
    return window.location.host;
  }
  return OPENGAME_PUBLIC_HOST_LABEL;
}

export function resolveOpenGamePlayerName(
  player: Player | null | undefined,
  storedName?: string | null
): string {
  const cleanedStored =
    storedName && storedName.trim().length > 0 ? sanitizeDisplayName(storedName, '') : '';
  if (cleanedStored && cleanedStored.toLowerCase() !== 'player') {
    return cleanedStored;
  }
  if (player && typeof player.handle === 'string' && player.handle.trim().length > 0) {
    return sanitizeDisplayName(player.handle, 'Player');
  }
  return cleanedStored || 'Player';
}

export function subscribeOpenGameLifecycle(handlers: OpenGameLifecycleHandlers): () => void {
  let disposed = false;
  const unsubs: Array<() => void> = [];

  const attach = (og: OpenGameClient) => {
    if (disposed) return;
    if (handlers.onPlayerChange) {
      try {
        handlers.onPlayerChange(og.player);
        unsubs.push(og.player.onChange(handlers.onPlayerChange));
      } catch {
        // Ignore if host bridge is unavailable
      }
    }
    if (handlers.onPauseChange) {
      try {
        unsubs.push(og.onPause(handlers.onPauseChange));
      } catch {
        // Ignore if host bridge is unavailable
      }
    }
    if (handlers.onHostMuteChange) {
      try {
        handlers.onHostMuteChange(og.audio.muted);
        unsubs.push(og.audio.onHostMute(handlers.onHostMuteChange));
      } catch {
        // Ignore if host bridge is unavailable
      }
    }
  };

  if (cachedOg) {
    attach(cachedOg);
  } else {
    void ensureOgSdk()
      .then((og) => attach(og))
      .catch(() => undefined);
  }

  return () => {
    disposed = true;
    for (const unsub of unsubs) {
      try {
        unsub();
      } catch {
        // Ignore cleanup failures
      }
    }
  };
}

export function getOpenGameInviteCode(): string | null {
  try {
    if (cachedOg?.invite.code) return cachedOg.invite.code;
  } catch {
    // Ignore and inspect URL params below
  }
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const join = params.get('join') ?? params.get('room') ?? params.get('challenge');
    return join && join.trim().length > 0 ? join.trim() : null;
  }
  return null;
}

export function buildOpenGameInviteLink(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  try {
    const sdkLink = cachedOg?.invite.link(normalized);
    if (sdkLink) return sdkLink;
  } catch {
    // Fall through to canonical page URL builder
  }
  if (typeof window !== 'undefined') {
    if (/\.opengame\.gg$/i.test(window.location.hostname)) {
      const url = new URL(OPENGAME_PUBLIC_PAGE_URL);
      url.searchParams.set('join', normalized);
      return url.toString();
    }
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('join', normalized);
    return url.toString();
  }
  return `?join=${encodeURIComponent(normalized)}`;
}

export async function submitOpenGameScore(
  boardKey: OpenGameBoardKey,
  timeMs: number,
  meta?: ScoreMeta
): Promise<boolean> {
  if (!canUseOpenGameLeaderboards()) return false;
  try {
    const og = await ensureOgSdk();
    const boardSpec = (LOCAL_MANIFEST_BOARDS.leaderboards ?? []).find((b) => b.key === boardKey);
    const minAllowed = boardSpec?.min ?? 500;
    const maxAllowed = boardSpec?.max ?? 120_000;
    const rawRounded = Math.round(timeMs);
    if (rawRounded < minAllowed || rawRounded > maxAllowed) {
      return false;
    }
    const res = await og.leaderboard(boardKey).submit(rawRounded, meta);
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchOpenGameTopBoard(
  boardKey: OpenGameBoardKey,
  limit = 25
): Promise<LeaderboardPage | null> {
  if (!canUseOpenGameLeaderboards()) return null;
  try {
    const og = await ensureOgSdk();
    const res = await og.leaderboard(boardKey).top({ limit });
    return res.ok ? res.value : null;
  } catch {
    return null;
  }
}

export async function openExternalUrl(url: string): Promise<boolean> {
  try {
    const og = await ensureOgSdk();
    if (og.capabilities.includes('external-links')) {
      const res = await og.openLink(url);
      return res.ok;
    }
  } catch {
    // Fall through to false
  }
  return false;
}

export function trackOpenGameEvent(
  name: string,
  props?: Record<string, string | number | boolean>
): void {
  try {
    if (cachedOg?.capabilities.includes('analytics')) {
      cachedOg.track(name, props);
    }
  } catch {
    // Telemetry must never interrupt gameplay
  }
}

/**
 * Installs desktop frame containment rules:
 * - Blocks unexpected page scroll keys when focus is not inside a form input
 * - Keeps Tab cycling cleanly within interactive controls inside the frame
 * - Releases held keys on window blur / tab hidden so keys never stick
 */
export function installDesktopFrameGuards(onFocusLost: () => void): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const SCROLL_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    const isInteractiveButton = Boolean(
      target?.closest('button, a, [role="button"]')
    );
    const isTextControl =
      tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(target?.isContentEditable);
    if (!isTextControl && !(isInteractiveButton && e.key === ' ') && SCROLL_KEYS.has(e.key)) {
      e.preventDefault();
    }
  };

  const onBlur = () => {
    onFocusLost();
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      onFocusLost();
    }
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
