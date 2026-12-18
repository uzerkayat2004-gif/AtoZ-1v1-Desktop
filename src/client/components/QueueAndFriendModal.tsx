import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { showToast } from '../utils/toast';
import { buildFriendRoomSharePayload } from '../../shared/shareLinks';
import { ArrowLeft, Check, Copy, Home, Link2, Loader2, Play, Swords, Users, X } from 'lucide-react';
import { formatLocalAndUtcTime } from '../../shared/calendar';
import {
  FRIEND_ROOM_CONFIG,
  MATCHMAKING_CONFIG,
} from '../../shared/config';
import { SEQUENCE_LABELS } from '../../shared/sequences';
import {
  FRIEND_INTRO_TAUNTS,
  FRIEND_WIN_TAUNTS,
  sanitizeFriendTauntConfig,
} from '../../shared/taunts';
import type {
  AudioProfile,
  FriendRoom,
  MatchState,
  QueueType,
  SequenceMode,
} from '../../shared/types';
import { apiClient } from '../engine/apiClient';
import { buildOpenGameInviteLink } from '../engine/opengameBridge';
import { copyTextToClipboard } from '../engine/shareCard';
import { soundEngine } from '../engine/soundEngine';
import {
  isTabHidden,
  startMatchFoundTitleFlash,
  stopMatchFoundTitleFlash,
} from '../utils/tabMatchAlert';
import { FriendTauntPicker } from './FriendTauntPicker';

type QueueOverlayProps = {
  queue: QueueType | null;
  userId: string;
  challengeName: string;
  audioProfile?: AudioProfile | undefined;
  onMatched: (match: MatchState) => void;
  onCancel: () => void;
  onHome?: (() => void) | undefined;
};

function QueueSearchDialog({
  queue,
  userId,
  challengeName,
  audioProfile = 'thock',
  onMatched,
  onCancel,
  onHome,
}: {
  queue: QueueType;
  userId: string;
  challengeName: string;
  audioProfile?: AudioProfile | undefined;
  onMatched: (match: MatchState) => void;
  onCancel: () => void;
  onHome?: (() => void) | undefined;
}) {
  const [waitedMs, setWaitedMs] = useState(0);
  const [botOfferAvailable, setBotOfferAvailable] = useState(false);
  const [botAccepted, setBotAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onMatchedRef = useRef(onMatched);
  const audioProfileRef = useRef<AudioProfile>(audioProfile);
  useEffect(() => {
    onMatchedRef.current = onMatched;
    audioProfileRef.current = audioProfile;
  }, [onMatched, audioProfile]);
  const joinedAtMsRef = useRef<number>(0);
  const matchedDeliveredRef = useRef(false);
  const deliverMatchRef = useRef<(m: MatchState) => void>(() => undefined);

  useEffect(() => {
    let cancelled = false;
    matchedDeliveredRef.current = false;
    joinedAtMsRef.current = Date.now();
    queueMicrotask(() => {
      if (!cancelled) setWaitedMs(0);
    });

    const deliverMatch = (match: MatchState) => {
      if (cancelled || matchedDeliveredRef.current) return;
      matchedDeliveredRef.current = true;
      const hiddenNow = isTabHidden();
      soundEngine.playMatchFound(audioProfileRef.current, { allowWhenHidden: hiddenNow });
      if (hiddenNow) {
        startMatchFoundTitleFlash();
      } else {
        stopMatchFoundTitleFlash();
      }
      onMatchedRef.current(match);
    };
    deliverMatchRef.current = deliverMatch;

    const syncClockFromWaited = (serverWaitedMs?: number) => {
      const now = Date.now();
      if (typeof serverWaitedMs === 'number' && Number.isFinite(serverWaitedMs) && serverWaitedMs > 0) {
        const inferredJoin = now - serverWaitedMs;
        if (inferredJoin < joinedAtMsRef.current) {
          joinedAtMsRef.current = inferredJoin;
        }
      }
      if (!cancelled) {
        setWaitedMs(Math.max(0, now - joinedAtMsRef.current));
      }
    };

    const tickInterval = window.setInterval(() => {
      if (!cancelled) {
        setWaitedMs(Math.max(0, Date.now() - joinedAtMsRef.current));
      }
    }, 100);

    const pollOnce = () => {
      if (cancelled || matchedDeliveredRef.current) return;
      void apiClient
        .getQueueStatus({ away: isTabHidden() })
        .then((res) => {
          if (cancelled || matchedDeliveredRef.current) return;
          syncClockFromWaited(res.waitedMs);
          if (res.status === 'matched' && res.match) {
            deliverMatch(res.match);
          } else if (res.status === 'bot-available' && queue !== 'duel-daily') {
            setBotOfferAvailable(true);
          }
        })
        .catch(() => {
          // Keep retrying cleanly
        });
    };

    void apiClient
      .joinQueue(queue, { away: isTabHidden() })
      .then((res) => {
        if (cancelled || matchedDeliveredRef.current) return;
        syncClockFromWaited(res.waitedMs);
        if (res.status === 'matched' && res.match) {
          deliverMatch(res.match);
        } else if (res.status === 'bot-available' && queue !== 'duel-daily') {
          setBotOfferAvailable(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to join matchmaking queue');
        }
      });

    const pollInterval = window.setInterval(pollOnce, MATCHMAKING_CONFIG.pollIntervalMs);

    const onVisibilityChange = () => {
      if (cancelled || matchedDeliveredRef.current) return;
      if (!isTabHidden()) {
        stopMatchFoundTitleFlash();
        setWaitedMs(Math.max(0, Date.now() - joinedAtMsRef.current));
        pollOnce();
      } else {
        pollOnce();
      }
    };

    const onPageClose = (ev: Event) => {
      if (matchedDeliveredRef.current) return;
      if ('persisted' in ev && (ev as PageTransitionEvent).persisted) return;
      apiClient.leaveQueueKeepalive();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageClose);
    window.addEventListener('beforeunload', onPageClose);

    return () => {
      cancelled = true;
      window.clearInterval(tickInterval);
      window.clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageClose);
      window.removeEventListener('beforeunload', onPageClose);
    };
  }, [queue, userId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        void apiClient.leaveQueue().catch(() => undefined);
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const targetSec = Math.round(MATCHMAKING_CONFIG.botFallbackWaitMs / 1000);
  const showBotOffer = queue !== 'duel-daily' && botOfferAvailable;

  const statusText = showBotOffer
    ? 'No other players joined yet — play a balanced Smart Bot now?'
    : queue === 'duel-daily'
      ? waitedMs >= targetSec * 650
        ? 'Finding your opponent — matching in a moment...'
        : 'Searching for an opponent...'
      : waitedMs >= targetSec * 650
        ? 'Finalizing opponent search — Smart Bot ready if idle at 10s...'
        : waitedMs >= 3000
          ? 'Checking active players (Smart Bot fallback at 10s)...'
          : 'Searching for an online opponent (up to 10s)...';

  const handleAcceptBot = async () => {
    if (matchedDeliveredRef.current) return;
    setBotAccepted(true);
    setError(null);
    try {
      const res = await apiClient.acceptBotMatch();
      deliverMatchRef.current(res.match);
    } catch (err) {
      if (!matchedDeliveredRef.current) {
        setBotAccepted(false);
        setError(err instanceof Error ? err.message : 'Could not start bot match.');
      }
    }
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Matchmaking Queue"
    >
      <div className="glass-bezel max-h-[92dvh] w-full max-w-sm overflow-y-auto overflow-x-hidden">
        <div className="glass-chamber space-y-5 p-6 text-center">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                void apiClient.leaveQueue().catch(() => undefined);
                onCancel();
              }}
              className="btn btn-ghost btn-sm px-2 text-xs"
              aria-label="Back"
              data-testid="nav-back-btn"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                void apiClient.leaveQueue().catch(() => undefined);
                (onHome ?? onCancel)();
              }}
              className="btn btn-ghost btn-sm px-2 text-xs"
              aria-label="Home"
              data-testid="nav-home-btn"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </button>
          </div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Loader2 className={`h-6 w-6 ${showBotOffer ? '' : 'animate-spin'}`} />
          </div>
          <div className="space-y-1">
            <div className="eyebrow">{queue === 'ranked' ? 'Ranked 1v1' : 'Today’s 1v1'}</div>
            <h2 className="text-xl font-extrabold text-ink">{challengeName}</h2>
            <p className="text-xs font-semibold text-ink-2">{statusText}</p>
          </div>

          <div className="subtile rounded-xl px-4 py-2 font-mono text-lg font-extrabold text-ink">
            {(waitedMs / 1000).toFixed(1)}s
            <span className="ml-2 text-xs font-semibold text-ink-3">
              / {targetSec}s {queue === 'ranked' ? 'human search' : 'searching'}
            </span>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-danger">
              {error}
            </div>
          )}

          {showBotOffer ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={botAccepted}
                onClick={() => void handleAcceptBot()}
                className="btn btn-primary w-full"
              >
                <Swords className="h-4 w-4" />
                {botAccepted ? 'Starting vs Smart Bot...' : 'Play vs Smart Bot'}
              </button>
              <button
                type="button"
                onClick={() => {
                  void apiClient.leaveQueue().catch(() => undefined);
                  onCancel();
                }}
                className="btn btn-ghost w-full"
              >
                Cancel Search
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                void apiClient.leaveQueue().catch(() => undefined);
                onCancel();
              }}
              className="btn btn-secondary w-full"
            >
              Cancel Search
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}

export function QueueOverlay({
  queue,
  userId,
  challengeName,
  audioProfile,
  onMatched,
  onCancel,
  onHome,
}: QueueOverlayProps) {
  if (!queue) return null;
  return (
    <QueueSearchDialog
      key={queue}
      queue={queue}
      userId={userId}
      challengeName={challengeName}
      audioProfile={audioProfile}
      onMatched={onMatched}
      onCancel={onCancel}
      onHome={onHome}
    />
  );
}

type FriendDuelModalProps = {
  open: boolean;
  userId: string;
  initialJoinCode?: string | undefined;
  initialLobbyRoomCode?: string | undefined;
  autoCreate?: boolean | undefined;
  todayPostUrl?: string | null | undefined;
  audioProfile?: AudioProfile | undefined;
  onMatched: (match: MatchState, roomCode?: string) => void;
  onRecordGhostForRoom?: ((room: FriendRoom) => void) | undefined;
  onClose: () => void;
  onHome?: (() => void) | undefined;
};

function FriendDuelDialogBody({
  userId,
  initialJoinCode,
  initialLobbyRoomCode,
  autoCreate = false,
  todayPostUrl,
  audioProfile = 'thock',
  onMatched,
  onRecordGhostForRoom,
  onClose,
  onHome,
}: {
  userId: string;
  initialJoinCode?: string | undefined;
  initialLobbyRoomCode?: string | undefined;
  autoCreate?: boolean | undefined;
  todayPostUrl?: string | null | undefined;
  audioProfile?: AudioProfile | undefined;
  onMatched: (match: MatchState, roomCode?: string) => void;
  onRecordGhostForRoom?: ((room: FriendRoom) => void) | undefined;
  onClose: () => void;
  onHome?: (() => void) | undefined;
}) {
  const [tab, setTab] = useState<'create' | 'join'>(
    initialLobbyRoomCode ? 'create' : initialJoinCode ? 'join' : 'create'
  );
  const [sequenceMode, setSequenceMode] = useState<SequenceMode>('classic');
  const [seriesFormat, setSeriesFormat] = useState<3 | 5>(3);
  const [introId, setIntroId] = useState(FRIEND_INTRO_TAUNTS[0]?.id ?? '');
  const [winId, setWinId] = useState(FRIEND_WIN_TAUNTS[0]?.id ?? '');
  const [customNote, setCustomNote] = useState('');
  const [room, setRoom] = useState<FriendRoom | null>(null);
  const [joinCode, setJoinCode] = useState((initialJoinCode ?? '').toUpperCase());
  const [busy, setBusy] = useState(() =>
    Boolean(initialLobbyRoomCode || (autoCreate && !initialJoinCode))
  );
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLiveServer = apiClient.isLiveMultiplayerActive();
  const [offlineHintCode, setOfflineHintCode] = useState<string | null>(null);
  const showOfflineHint = Boolean(room && !isLiveServer && offlineHintCode === room.code);
  const matchedDoneRef = useRef(false);
  const autoCreateFiredRef = useRef(false);
  const onMatchedRef = useRef(onMatched);
  const audioProfileRef = useRef(audioProfile);

  useEffect(() => {
    onMatchedRef.current = onMatched;
    audioProfileRef.current = audioProfile;
  }, [onMatched, audioProfile]);

  useEffect(() => {
    if (!initialLobbyRoomCode) return;
    let active = true;
    void apiClient
      .getRoomStatus(initialLobbyRoomCode)
      .then((res) => {
        if (!active) return;
        if (res.match && !matchedDoneRef.current) {
          matchedDoneRef.current = true;
          onMatchedRef.current(res.match, initialLobbyRoomCode);
          return;
        }
        if (res.room) {
          setRoom(res.room);
        } else {
          setError('Live room expired or not found — create a new one below.');
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load lobby');
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [initialLobbyRoomCode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (room && !matchedDoneRef.current) {
          void apiClient.leaveRoom(room.code).catch(() => undefined);
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, room]);

  useEffect(() => {
    if (!room) return;
    const code = room.code;
    const timer = window.setTimeout(() => setOfflineHintCode(code), 5000);
    return () => window.clearTimeout(timer);
  }, [room]);

  useEffect(() => {
    if (!autoCreate || initialJoinCode || autoCreateFiredRef.current) return;
    autoCreateFiredRef.current = true;
    const tauntCheck = sanitizeFriendTauntConfig({
      introId: FRIEND_INTRO_TAUNTS[0]?.id ?? null,
      winId: FRIEND_WIN_TAUNTS[0]?.id ?? null,
      customNote: null,
    });
    void apiClient
      .createRoom({
        sequenceMode: 'classic',
        seriesFormat: 3,
        ...(tauntCheck.ok && tauntCheck.value ? { taunts: tauntCheck.value } : {}),
      })
      .then((created) => setRoom(created))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to create room'))
      .finally(() => setBusy(false));
  }, [autoCreate, initialJoinCode]);

  useEffect(() => {
    if (!room) return;
    let active = true;

    const handleMatched = (m: MatchState) => {
      if (!active || matchedDoneRef.current) return;
      matchedDoneRef.current = true;
      const hiddenNow = isTabHidden();
      soundEngine.playMatchFound(audioProfileRef.current, { allowWhenHidden: hiddenNow });
      if (hiddenNow) {
        startMatchFoundTitleFlash();
      } else {
        stopMatchFoundTitleFlash();
      }
      onMatchedRef.current(m, room.code);
    };

    const unsubWs = apiClient.subscribeRoom(room.code, {
      onMatched: handleMatched,
    });

    const checkRoomNow = () => {
      void apiClient
        .getRoomStatus(room.code)
        .then((res) => {
          if (!active || matchedDoneRef.current) return;
          if (res.match) {
            handleMatched(res.match);
          } else if (!res.room) {
            setRoom(null);
            setError('Room expired (15m limit) — create a new invite link.');
          }
        })
        .catch(() => undefined);
    };

    const poll = window.setInterval(checkRoomNow, 1500);
    const onVisibility = () => {
      if (!active || matchedDoneRef.current) return;
      if (!isTabHidden()) {
        stopMatchFoundTitleFlash();
        checkRoomNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      active = false;
      unsubWs();
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [room, userId]);

  const handleCreate = async () => {
    const tauntCheck = sanitizeFriendTauntConfig({
      introId: introId || null,
      winId: winId || null,
      customNote: customNote || null,
    });
    if (!tauntCheck.ok) {
      setError(tauntCheck.error);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await apiClient.createRoom({
        sequenceMode,
        seriesFormat,
        ...(tauntCheck.value ? { taunts: tauntCheck.value } : {}),
      });
      setRoom(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (matchedDoneRef.current) return;
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== FRIEND_ROOM_CONFIG.codeLength) {
      setError(`Enter a ${FRIEND_ROOM_CONFIG.codeLength}-character room code.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const res = await apiClient.joinRoom(cleaned);
      if (matchedDoneRef.current) return;
      matchedDoneRef.current = true;
      onMatched(res.match, cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join room');
    } finally {
      setBusy(false);
    }
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Friend Duel"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (room && !matchedDoneRef.current) {
            void apiClient.leaveRoom(room.code).catch(() => undefined);
          }
          onClose();
        }
      }}
    >
      <div className="glass-bezel max-h-[92dvh] w-full max-w-md overflow-y-auto overflow-x-hidden">
        <div className="glass-chamber space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (room && !matchedDoneRef.current) {
                    void apiClient.leaveRoom(room.code).catch(() => undefined);
                  }
                  onClose();
                }}
                className="btn btn-ghost btn-sm px-2 text-xs"
                aria-label="Back"
                data-testid="nav-back-btn"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (room && !matchedDoneRef.current) {
                    void apiClient.leaveRoom(room.code).catch(() => undefined);
                  }
                  (onHome ?? onClose)();
                }}
                className="btn btn-ghost btn-sm px-2 text-xs"
                aria-label="Home"
                data-testid="nav-home-btn"
              >
                <Home className="h-3.5 w-3.5" />
                Home
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                if (room && !matchedDoneRef.current) {
                  void apiClient.leaveRoom(room.code).catch(() => undefined);
                }
                onClose();
              }}
              className="btn btn-ghost btn-sm px-2"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-accent" />
            <h2 className="text-lg font-extrabold text-ink">Invite a Friend</h2>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-black/5 p-1 dark:bg-black/25">
            <button
              type="button"
              onClick={() => {
                setTab('create');
                setError(null);
              }}
              className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                tab === 'create'
                  ? 'bg-accent text-[var(--color-accent-ink)]'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              Invite Link
            </button>
            <button
              type="button"
              onClick={() => {
                if (room && !matchedDoneRef.current) {
                  void apiClient.leaveRoom(room.code).catch(() => undefined);
                  setRoom(null);
                }
                setTab('join');
                setError(null);
              }}
              className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                tab === 'join'
                  ? 'bg-accent text-[var(--color-accent-ink)]'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              Join Code
            </button>
          </div>

          {tab === 'create' ? (
            room ? (
              <div className="space-y-3 text-center">
                <p className="text-xs font-medium text-ink-2">
                  Send this invite link to jump straight into the 1v1 lobby. Expires{' '}
                  {formatLocalAndUtcTime(room.expiresAt ?? room.createdAt + FRIEND_ROOM_CONFIG.ttlSec * 1000)}.
                </p>
                <div className="subtile rounded-2xl py-3 font-mono text-3xl font-extrabold tracking-[0.25em] text-accent">
                  {room.code}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const payload = buildFriendRoomSharePayload({
                        code: room.code,
                        inviteUrl: buildOpenGameInviteLink(room.code),
                        todayPostUrl,
                      });
                      const ok = await copyTextToClipboard(payload.copyLink);
                      if (!ok) {
                        showToast('Could not copy automatically — use Share Link or copy the code.');
                        return;
                      }
                      setCopied(true);
                      showToast('Invite link & code copied!');
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="btn btn-secondary"
                    data-testid="copy-friend-invite-link"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy Invite Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const payload = buildFriendRoomSharePayload({
                        code: room.code,
                        inviteUrl: buildOpenGameInviteLink(room.code),
                        todayPostUrl,
                      });
                      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                        void navigator
                          .share({
                            title: payload.title,
                            text: payload.text,
                            url: payload.url,
                          })
                          .catch((err) => {
                            if (err instanceof DOMException && err.name === 'AbortError') return;
                            void copyTextToClipboard(payload.copyLink).then((ok) => {
                              showToast(
                                ok
                                  ? 'Invite link & code copied!'
                                  : 'Share cancelled — copy the room code manually.'
                              );
                            });
                          });
                      } else {
                        void copyTextToClipboard(payload.copyLink).then((ok) => {
                          showToast(
                            ok
                              ? 'Invite link & code copied!'
                              : 'Could not copy automatically — share code ' + room.code
                          );
                        });
                      }
                    }}
                    className="btn btn-primary"
                  >
                    <Link2 className="h-4 w-4" />
                    Share Link
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2 pt-1 text-xs font-semibold text-ink-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  {isLiveServer
                    ? 'Live lobby open — waiting for friend to join...'
                    : 'Waiting for friend to open link (60s ready lobby)...'}
                </div>
                {showOfflineHint && (
                  <div
                    className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-left text-[11px] font-medium text-ink-2"
                    data-testid="friend-room-offline-notice"
                  >
                    Offline/local preview mode: live friend lobbies sync once the multiplayer server is connected, or you can record a Ghost run right now.
                  </div>
                )}
                {onRecordGhostForRoom && (
                  <button
                    type="button"
                    onClick={() => onRecordGhostForRoom(room)}
                    className="btn btn-ghost btn-sm w-full text-xs text-accent"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Friend offline? Set ghost to race later
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-3">
                    Sequence
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['classic', 'reverse', 'shuffled'] as SequenceMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSequenceMode(m)}
                        className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
                          sequenceMode === m
                            ? 'bg-accent text-[var(--color-accent-ink)]'
                            : 'subtile text-ink-2 hover:text-ink'
                        }`}
                      >
                        {SEQUENCE_LABELS[m]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-3">
                    Format
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([3, 5] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setSeriesFormat(fmt)}
                        className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
                          seriesFormat === fmt
                            ? 'bg-accent text-[var(--color-accent-ink)]'
                            : 'subtile text-ink-2 hover:text-ink'
                        }`}
                      >
                        Best of {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <FriendTauntPicker
                  introId={introId}
                  onChangeIntroId={setIntroId}
                  winId={winId}
                  onChangeWinId={setWinId}
                  customNote={customNote}
                  onChangeCustomNote={setCustomNote}
                  noteError={null}
                />

                {error && <div className="text-xs font-semibold text-danger">{error}</div>}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCreate()}
                  className="btn btn-primary w-full"
                >
                  <Swords className="h-4 w-4" />
                  {busy ? 'Creating Link...' : 'Create Invite Link'}
                </button>
              </div>
            )
          ) : (
            <form onSubmit={(e) => void handleJoin(e)} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="friend-room-code"
                  className="text-xs font-bold uppercase tracking-wider text-ink-3"
                >
                  5-Character Room Code
                </label>
                <input
                  id="friend-room-code"
                  type="text"
                  maxLength={FRIEND_ROOM_CONFIG.codeLength}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="E.g. K7M2P"
                  className="subtile w-full rounded-xl px-4 py-3 text-center font-mono text-xl font-extrabold uppercase tracking-[0.25em] text-ink placeholder:text-ink-3"
                />
              </div>

              {error && <div className="text-xs font-semibold text-danger">{error}</div>}

              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                {busy ? 'Joining...' : 'Join Friend Match'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}

export function FriendDuelModal({
  open,
  userId,
  initialJoinCode,
  initialLobbyRoomCode,
  autoCreate,
  todayPostUrl,
  audioProfile,
  onMatched,
  onRecordGhostForRoom,
  onClose,
  onHome,
}: FriendDuelModalProps) {
  if (!open) return null;
  return (
    <FriendDuelDialogBody
      key={`${initialLobbyRoomCode ?? initialJoinCode ?? 'friend-dialog'}:${autoCreate ? 'auto' : 'manual'}`}
      userId={userId}
      initialJoinCode={initialJoinCode}
      initialLobbyRoomCode={initialLobbyRoomCode}
      autoCreate={autoCreate}
      todayPostUrl={todayPostUrl}
      audioProfile={audioProfile}
      onMatched={onMatched}
      onRecordGhostForRoom={onRecordGhostForRoom}
      onClose={onClose}
      onHome={onHome}
    />
  );
}
