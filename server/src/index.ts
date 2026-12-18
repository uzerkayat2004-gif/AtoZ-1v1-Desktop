import { getUtcDayKey, isValidDayKey } from '../../src/shared/calendar';
import { APP_VERSION, FRIEND_ROOM_CONFIG } from '../../src/shared/config';
import {
  generateChallengeJoinCode,
  isValidChallengeJoinCode,
  normalizeChallengeJoinCode,
} from '../../src/shared/shareLinks';
import { sanitizeFriendTauntConfig } from '../../src/shared/taunts';
import type { CupTournamentView, FriendRoomCreateRequest, QueueType } from '../../src/shared/types';
import { ChallengeDO } from './ChallengeDO';
import { CupDO } from './CupDO';
import { MatchDO } from './MatchDO';
import { MatchmakerDO } from './MatchmakerDO';
import { RoomDO } from './RoomDO';
import { playerClaimToParticipant } from './matchHelpers';
import {
  MAX_HTTP_BODY_BYTES,
  buildCorsHeaders,
  checkIsolateRateLimit,
  extractBearerToken,
  getClientIp,
  isOriginPermitted,
  issuePlayerToken,
  jsonResponse,
  readBoundedJson,
  readBoundedText,
  safeDecodeURIComponent,
  sanitizePlayerClaim,
  verifyPlayerToken,
} from './security';
import type { Env, RoomInitPayload } from './types';

export { ChallengeDO, CupDO, MatchDO, MatchmakerDO, RoomDO };

function getPreviousDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  if (!y || !m || !d) return getUtcDayKey(Date.now() - 86_400_000, null);
  return new Date(Date.UTC(y, m - 1, d) - 86_400_000).toISOString().slice(0, 10);
}

function sanitizeDayKey(raw: string | null | undefined): string {
  const today = getUtcDayKey(Date.now(), null);
  const yesterday = getPreviousDayKey(today);
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (isValidDayKey(clean) && (clean === today || clean === yesterday)) return clean;
  return today;
}

function rateLimitResponse(retryAfterSec: number, request: Request, env: Env): Response {
  const res = jsonResponse(
    { error: 'Too many requests. Please slow down and try again.' },
    429,
    request,
    env
  );
  res.headers.set('Retry-After', String(retryAfterSec));
  return res;
}

function sanitizeRoomCode(raw: string): string | null {
  const clean = normalizeChallengeJoinCode(raw);
  if (clean.length !== FRIEND_ROOM_CONFIG.codeLength || !/^[A-Z0-9]+$/.test(clean)) {
    return null;
  }
  return clean;
}

function sanitizeMatchId(raw: string): string | null {
  const clean = raw.trim();
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(clean)) return null;
  return clean;
}

async function forwardJson(
  res: Response,
  request: Request,
  env: Env
): Promise<Response> {
  const data = await res.json().catch(() => ({ error: 'Invalid upstream JSON' }));
  return jsonResponse(data, res.status, request, env);
}

async function requireAuthUser(request: Request, env: Env): Promise<string | null> {
  const token = extractBearerToken(request);
  if (!token) return null;
  const claims = await verifyPlayerToken(token, env, request.url);
  return claims?.userId ?? null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handleRequest(request, env);
    } catch {
      return jsonResponse({ error: 'Internal server error.' }, 500, request, env);
    }
  },
};

async function handleRequest(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const isWs = request.headers.get('Upgrade') === 'websocket';
    const clientIp = getClientIp(request);

    if (!isOriginPermitted(request, env, isWs)) {
      return jsonResponse({ error: 'Origin not allowed.' }, 403, request, env);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request, env),
      });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          service: 'atoz-1v1-multiplayer',
          version: APP_VERSION,
          serverNow: Date.now(),
        },
        200,
        request,
        env
      );
    }

    // Session token minting (no accounts/passwords; binds caller's client userId via HMAC)
    if (url.pathname === '/api/session' && request.method === 'POST') {
      const rl = checkIsolateRateLimit(`session:${clientIp}`, 20, 60_000);
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec, request, env);
      const parsed = await readBoundedJson<{ player?: unknown }>(request, 4096);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
      const claim = sanitizePlayerClaim(parsed.data.player ?? parsed.data);
      if (!claim) return jsonResponse({ error: 'Invalid player claim.' }, 400, request, env);
      const token = await issuePlayerToken(claim.userId, env, request.url);
      return jsonResponse({ token, userId: claim.userId, serverNow: Date.now() }, 200, request, env);
    }

    // Matchmaker routes
    if (url.pathname.startsWith('/api/queue/')) {
      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);
      const stub = env.MATCHMAKER.get(env.MATCHMAKER.idFromName('global'));

      if (url.pathname === '/api/queue/join' && request.method === 'POST') {
        const parsed = await readBoundedJson<{ queue?: QueueType; player?: unknown; away?: boolean }>(request, 4096);
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
        const claim = sanitizePlayerClaim(parsed.data.player);
        if (!claim || claim.userId !== userId) {
          return jsonResponse({ error: 'Player claim does not match token.' }, 403, request, env);
        }
        const doRes = await stub.fetch('http://do/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            queue: parsed.data.queue,
            participant: playerClaimToParticipant(claim),
            ...(typeof parsed.data.away === 'boolean' ? { away: parsed.data.away } : {}),
          }),
        });
        return forwardJson(doRes, request, env);
      }

      if (url.pathname === '/api/queue/status' && request.method === 'GET') {
        const away = url.searchParams.get('away');
        const targetUrl = away !== null ? `http://do/status?away=${encodeURIComponent(away)}` : 'http://do/status';
        const doRes = await stub.fetch(targetUrl, {
          method: 'GET',
          headers: { 'X-Verified-User': userId },
        });
        return forwardJson(doRes, request, env);
      }

      if (url.pathname === '/api/queue/accept-bot' && request.method === 'POST') {
        const parsed = await readBoundedJson<{ queue?: QueueType; player?: unknown }>(request, 4096);
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
        const claim = parsed.data.player ? sanitizePlayerClaim(parsed.data.player) : null;
        if (claim && claim.userId !== userId) {
          return jsonResponse({ error: 'Player claim does not match token.' }, 403, request, env);
        }
        const doRes = await stub.fetch('http://do/accept-bot', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': userId,
          },
          body: JSON.stringify({
            queue: parsed.data.queue,
            ...(claim ? { participant: playerClaimToParticipant(claim) } : {}),
          }),
        });
        return forwardJson(doRes, request, env);
      }

      if (url.pathname === '/api/queue/leave' && request.method === 'POST') {
        const doRes = await stub.fetch('http://do/leave', {
          method: 'POST',
          headers: { 'X-Verified-User': userId },
        });
        return forwardJson(doRes, request, env);
      }
    }

    // Friend room creation
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);

      const parsed = await readBoundedJson<FriendRoomCreateRequest & { player?: unknown }>(request, 4096);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
      const claim = sanitizePlayerClaim(parsed.data.player);
      if (!claim || claim.userId !== userId) {
        return jsonResponse({ error: 'Player claim does not match token.' }, 403, request, env);
      }

      const sequenceMode =
        parsed.data.sequenceMode === 'reverse' || parsed.data.sequenceMode === 'shuffled'
          ? parsed.data.sequenceMode
          : 'classic';
      const seriesFormat: 3 | 5 = parsed.data.seriesFormat === 5 ? 5 : 3;
      const tauntRes = sanitizeFriendTauntConfig(parsed.data.taunts);
      if (!tauntRes.ok) {
        return jsonResponse({ error: tauntRes.error }, 400, request, env);
      }

      const rawCustom = parsed.data.customRule;
      const sanitizedCustomRule =
        rawCustom &&
        Array.isArray(rawCustom.sequence) &&
        rawCustom.sequence.length >= 4 &&
        rawCustom.sequence.length <= 120
          ? {
              ...(typeof rawCustom.challengeId === 'string' && rawCustom.challengeId.trim()
                ? { challengeId: rawCustom.challengeId.trim().slice(0, 80) }
                : {}),
              ruleLabel:
                (typeof rawCustom.ruleLabel === 'string' ? rawCustom.ruleLabel : 'Custom')
                  .replace(/[\u0000-\u001F\u007F<>]/g, '')
                  .trim()
                  .slice(0, 60) || 'Custom',
              sequence: rawCustom.sequence
                .filter((ch): ch is string => typeof ch === 'string' && /^[A-Z]$/.test(ch))
                .slice(0, 120),
              limitMs: Math.max(
                5000,
                Math.min(120_000, Math.round(Number(rawCustom.limitMs) || 30_000))
              ),
              clickOnly: Boolean(rawCustom.clickOnly || rawCustom.mirrored),
              suddenDeath: Boolean(rawCustom.suddenDeath),
              blackoutImmediate: Boolean(rawCustom.blackoutImmediate),
              mirrored: Boolean(rawCustom.mirrored),
            }
          : undefined;

      for (let attempt = 0; attempt < 4; attempt++) {
        const fullCode = generateChallengeJoinCode();
        const code = fullCode.slice(0, FRIEND_ROOM_CONFIG.codeLength);
        if (!isValidChallengeJoinCode(fullCode)) continue;
        const payload: RoomInitPayload = {
          code,
          host: playerClaimToParticipant(claim),
          sequenceMode,
          seriesFormat,
          taunts: tauntRes.value,
          ...(sanitizedCustomRule && sanitizedCustomRule.sequence.length >= 4
            ? { customRule: sanitizedCustomRule }
            : {}),
        };
        const stub = env.ROOM.get(env.ROOM.idFromName(code));
        const res = await stub.fetch('http://do/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.status === 409) continue;
        const body = (await res.json()) as { room?: unknown; error?: string };
        return jsonResponse(body.room ?? body, res.status, request, env);
      }
      return jsonResponse({ error: 'Unable to allocate room code.' }, 503, request, env);
    }

    // Room sub-routes: /api/rooms/:code(/join|/leave|/ghost|/ws)
    const roomMatch = /^\/api\/rooms\/([^/]+)(\/join|\/leave|\/ghost|\/ws)?$/.exec(url.pathname);
    if (roomMatch) {
      const decodedCode = safeDecodeURIComponent(roomMatch[1]!);
      const code = decodedCode ? sanitizeRoomCode(decodedCode) : null;
      if (!code) return jsonResponse({ error: 'Invalid room code.' }, 400, request, env);
      const sub = roomMatch[2] ?? '';
      const stub = env.ROOM.get(env.ROOM.idFromName(code));

      if (sub === '/ws' && isWs) {
        const wsHeaders = new Headers(request.headers);
        wsHeaders.set('X-Forwarded-Url', request.url);
        return stub.fetch(new Request('http://do/ws', { headers: wsHeaders }));
      }

      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);

      if (!sub && request.method === 'GET') {
        const doRes = await stub.fetch('http://do/status', {
          headers: { 'X-Verified-User': userId },
        });
        return forwardJson(doRes, request, env);
      }

      if (sub === '/leave' && request.method === 'POST') {
        const doRes = await stub.fetch('http://do/leave', {
          method: 'POST',
          headers: { 'X-Verified-User': userId },
        });
        return forwardJson(doRes, request, env);
      }

      if (sub === '/ghost' && request.method === 'POST') {
        const bodyText = await readBoundedText(request, 16384);
        if (!bodyText.ok) return jsonResponse({ error: bodyText.error }, bodyText.status, request, env);
        const doRes = await stub.fetch('http://do/ghost', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': userId,
          },
          body: bodyText.text,
        });
        return forwardJson(doRes, request, env);
      }

      if (sub === '/join' && request.method === 'POST') {
        const parsed = await readBoundedJson<{ player?: unknown }>(request, 4096);
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
        const claim = sanitizePlayerClaim(parsed.data.player);
        if (!claim || claim.userId !== userId) {
          return jsonResponse({ error: 'Player claim does not match token.' }, 403, request, env);
        }
        const doRes = await stub.fetch('http://do/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guest: playerClaimToParticipant(claim) }),
        });
        return forwardJson(doRes, request, env);
      }
    }

    // Match sub-routes: /api/matches/:matchId(/*)
    const matchRoute = /^\/api\/matches\/([^/]+)(\/[a-z-]+)?$/.exec(url.pathname);
    if (matchRoute) {
      const decodedMatch = safeDecodeURIComponent(matchRoute[1]!);
      const matchId = decodedMatch ? sanitizeMatchId(decodedMatch) : null;
      if (!matchId) return jsonResponse({ error: 'Invalid match ID.' }, 400, request, env);
      const action = matchRoute[2] ?? '';
      const stub = env.MATCH.get(env.MATCH.idFromName(matchId));

      if (action === '/ws' && isWs) {
        const wsHeaders = new Headers(request.headers);
        wsHeaders.set('X-Forwarded-Url', request.url);
        return stub.fetch(new Request('http://do/ws', { headers: wsHeaders }));
      }

      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);

      if (!action && request.method === 'GET') {
        const doRes = await stub.fetch('http://do/state', {
          headers: { 'X-Verified-User': userId },
        });
        return forwardJson(doRes, request, env);
      }

      const allowedActions = new Set([
        '/ready',
        '/presence',
        '/progress',
        '/heartbeat',
        '/finish-round',
        '/forfeit',
        '/emote',
        '/rematch',
      ]);
      if (allowedActions.has(action) && request.method === 'POST') {
        const bodyRes = await readBoundedText(request, MAX_HTTP_BODY_BYTES);
        if (!bodyRes.ok) return jsonResponse({ error: bodyRes.error }, bodyRes.status, request, env);
        const doRes = await stub.fetch(`http://do${action}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': userId,
          },
          body: bodyRes.text || '{}',
        });
        return forwardJson(doRes, request, env);
      }
    }

    // Daily Cup routes (/api/cup/*) backed by SQLite Durable Object per dayKey
    if (url.pathname.startsWith('/api/cup/')) {
      const authToken = extractBearerToken(request);
      const claims = authToken ? await verifyPlayerToken(authToken, env, request.url) : null;
      const verifiedUserId = claims?.userId ?? null;

      const attachYesterdayChamp = async (
        dk: string,
        cup: CupTournamentView | undefined
      ): Promise<void> => {
        if (!cup || cup.yesterdayChampion) return;
        try {
          const yKey = getPreviousDayKey(dk);
          const yStub = env.CUP.get(env.CUP.idFromName(yKey));
          const yRes = await yStub.fetch(`http://do/summary?dayKey=${encodeURIComponent(yKey)}`);
          if (yRes.ok) {
            const yBody = (await yRes.json()) as {
              champion?: CupTournamentView['yesterdayChampion'];
            };
            if (yBody?.champion) {
              cup.yesterdayChampion = yBody.champion;
            }
          }
        } catch {
          // Optional yesterday lookup
        }
      };

      if (url.pathname === '/api/cup/state' && request.method === 'GET') {
        const dk = sanitizeDayKey(url.searchParams.get('dayKey'));
        const stub = env.CUP.get(env.CUP.idFromName(dk));
        const headers: Record<string, string> = {};
        if (verifiedUserId) headers['X-Verified-User'] = verifiedUserId;
        const doRes = await stub.fetch(`http://do/state?dayKey=${encodeURIComponent(dk)}`, {
          headers,
        });
        const data = (await doRes.json().catch(() => null)) as {
          cup?: CupTournamentView;
          serverNow?: number;
          error?: string;
        } | null;
        if (doRes.ok && data?.cup) {
          await attachYesterdayChamp(dk, data.cup);
        }
        return jsonResponse(data ?? { error: 'Cup unavailable.' }, doRes.status, request, env);
      }

      if (!verifiedUserId) {
        return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);
      }

      if (url.pathname === '/api/cup/join' && request.method === 'POST') {
        const parsed = await readBoundedJson<{ dayKey?: string; player?: unknown }>(request, 4096);
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
        const dk = sanitizeDayKey(parsed.data.dayKey);
        const claim = sanitizePlayerClaim(parsed.data.player);
        if (!claim || claim.userId !== verifiedUserId) {
          return jsonResponse({ error: 'Player claim does not match token.' }, 403, request, env);
        }
        const stub = env.CUP.get(env.CUP.idFromName(dk));
        const doRes = await stub.fetch(`http://do/join?dayKey=${encodeURIComponent(dk)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': verifiedUserId,
          },
          body: JSON.stringify({ player: claim }),
        });
        const data = (await doRes.json().catch(() => null)) as {
          cup?: CupTournamentView;
          serverNow?: number;
          error?: string;
        } | null;
        if (doRes.ok && data?.cup) {
          await attachYesterdayChamp(dk, data.cup);
        }
        return jsonResponse(data ?? { error: 'Cup unavailable.' }, doRes.status, request, env);
      }

      if (url.pathname === '/api/cup/match/start' && request.method === 'POST') {
        const parsed = await readBoundedJson<{ dayKey?: string; matchId?: string }>(request, 1024);
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
        const dk = sanitizeDayKey(parsed.data.dayKey);
        const stub = env.CUP.get(env.CUP.idFromName(dk));
        const doRes = await stub.fetch(`http://do/match/start?dayKey=${encodeURIComponent(dk)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': verifiedUserId,
          },
          body: JSON.stringify({ matchId: parsed.data.matchId }),
        });
        return forwardJson(doRes, request, env);
      }

      if (url.pathname === '/api/cup/match/state' && request.method === 'GET') {
        const dk = sanitizeDayKey(url.searchParams.get('dayKey'));
        const matchId = url.searchParams.get('matchId') ?? '';
        const stub = env.CUP.get(env.CUP.idFromName(dk));
        const doRes = await stub.fetch(
          `http://do/match/state?dayKey=${encodeURIComponent(dk)}&matchId=${encodeURIComponent(matchId)}`,
          { headers: { 'X-Verified-User': verifiedUserId } }
        );
        return forwardJson(doRes, request, env);
      }

      if (
        (url.pathname === '/api/cup/match/ready' ||
          url.pathname === '/api/cup/match/start-round' ||
          url.pathname === '/api/cup/match/finish-round' ||
          url.pathname === '/api/cup/match/abandon') &&
        request.method === 'POST'
      ) {
        const parsed = await readBoundedJson<Record<string, unknown>>(request, 32768);
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
        const dk = sanitizeDayKey(parsed.data.dayKey as string | undefined);
        const subAction = url.pathname.replace('/api/cup', '');
        const stub = env.CUP.get(env.CUP.idFromName(dk));
        const doRes = await stub.fetch(`http://do${subAction}?dayKey=${encodeURIComponent(dk)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': verifiedUserId,
          },
          body: JSON.stringify(parsed.data),
        });
        if (url.pathname === '/api/cup/match/finish-round' && doRes.ok) {
          const data = (await doRes.json().catch(() => null)) as {
            finishResponse?: { cup?: CupTournamentView };
          } | null;
          if (data?.finishResponse?.cup) {
            await attachYesterdayChamp(dk, data.finishResponse.cup);
          }
          return jsonResponse(data ?? { error: 'Cup unavailable.' }, doRes.status, request, env);
        }
        return forwardJson(doRes, request, env);
      }

      if (url.pathname === '/api/cup/watch' && request.method === 'GET') {
        const dk = sanitizeDayKey(url.searchParams.get('dayKey'));
        const matchId = url.searchParams.get('matchId') ?? '';
        const stub = env.CUP.get(env.CUP.idFromName(dk));
        const doRes = await stub.fetch(
          `http://do/watch?dayKey=${encodeURIComponent(dk)}&matchId=${encodeURIComponent(matchId)}`,
          { headers: { 'X-Verified-User': verifiedUserId } }
        );
        return forwardJson(doRes, request, env);
      }
    }

    // Custom Challenges routes (ChallengeDO SQLite persistence across browsers)
    if (url.pathname === '/api/challenges' && request.method === 'POST') {
      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);
      const rl = checkIsolateRateLimit(`challenges:${userId}`, 20, 60_000);
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec, request, env);
      const bodyText = await readBoundedText(request, 32768);
      if (!bodyText.ok) return jsonResponse({ error: bodyText.error }, bodyText.status, request, env);
      const stub = env.CHALLENGE.get(env.CHALLENGE.idFromName('global'));
      const doRes = await stub.fetch('http://do/challenges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Verified-User': userId,
        },
        body: bodyText.text,
      });
      return forwardJson(doRes, request, env);
    }

    if (url.pathname === '/api/challenges/mine' && request.method === 'GET') {
      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);
      const stub = env.CHALLENGE.get(env.CHALLENGE.idFromName('global'));
      const doRes = await stub.fetch('http://do/challenges/mine', {
        method: 'GET',
        headers: { 'X-Verified-User': userId },
      });
      return forwardJson(doRes, request, env);
    }

    const challengeRoute = /^\/api\/challenges\/([^/]+)(\/attempt)?$/.exec(url.pathname);
    if (challengeRoute) {
      const decodedKey = safeDecodeURIComponent(challengeRoute[1]!);
      if (!decodedKey) return jsonResponse({ error: 'Invalid challenge key.' }, 400, request, env);
      const sub = challengeRoute[2] ?? '';
      const stub = env.CHALLENGE.get(env.CHALLENGE.idFromName('global'));

      if (!sub && request.method === 'GET') {
        const doRes = await stub.fetch(`http://do/challenges/${encodeURIComponent(decodedKey.trim())}`, {
          method: 'GET',
        });
        return forwardJson(doRes, request, env);
      }

      if (sub === '/attempt' && request.method === 'POST') {
        const userId = await requireAuthUser(request, env);
        if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);
        const rl = checkIsolateRateLimit(`challenge-attempt:${userId}`, 30, 60_000);
        if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec, request, env);
        const bodyText = await readBoundedText(request, 32768);
        if (!bodyText.ok) return jsonResponse({ error: bodyText.error }, bodyText.status, request, env);
        const doRes = await stub.fetch(
          `http://do/challenges/${encodeURIComponent(decodedKey.trim())}/attempt`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Verified-User': userId,
            },
            body: bodyText.text,
          }
        );
        return forwardJson(doRes, request, env);
      }
    }

    // Beat-My-Time Challenge short codes (ChallengeDO SQLite for OpenGame ?join=BT... sharing)
    if (url.pathname === '/api/beats' && request.method === 'POST') {
      const rl = checkIsolateRateLimit(`beats:${clientIp}`, 30, 60_000);
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec, request, env);
      const bodyText = await readBoundedText(request, 8192);
      if (!bodyText.ok) return jsonResponse({ error: bodyText.error }, bodyText.status, request, env);
      const stub = env.CHALLENGE.get(env.CHALLENGE.idFromName('global'));
      const doRes = await stub.fetch('http://do/beats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyText.text,
      });
      return forwardJson(doRes, request, env);
    }

    const beatRoute = /^\/api\/beats\/([^/]+)$/.exec(url.pathname);
    if (beatRoute && request.method === 'GET') {
      const decoded = safeDecodeURIComponent(beatRoute[1]!);
      if (!decoded) return jsonResponse({ error: 'Invalid beat code.' }, 400, request, env);
      const stub = env.CHALLENGE.get(env.CHALLENGE.idFromName('global'));
      const doRes = await stub.fetch(`http://do/beats/${encodeURIComponent(decoded.trim())}`, {
        method: 'GET',
      });
      return forwardJson(doRes, request, env);
    }

    return jsonResponse({ error: 'Route not found.' }, 404, request, env);
}
