import { APP_VERSION, FRIEND_ROOM_CONFIG } from '../../src/shared/config';
import {
  generateChallengeJoinCode,
  isValidChallengeJoinCode,
  normalizeChallengeJoinCode,
} from '../../src/shared/shareLinks';
import { sanitizeFriendTauntConfig } from '../../src/shared/taunts';
import type { FriendRoomCreateRequest, QueueType } from '../../src/shared/types';
import { MatchDO } from './MatchDO';
import { MatchmakerDO } from './MatchmakerDO';
import { RoomDO } from './RoomDO';
import { playerClaimToParticipant } from './matchHelpers';
import {
  buildCorsHeaders,
  extractBearerToken,
  isOriginPermitted,
  issuePlayerToken,
  jsonResponse,
  readBoundedJson,
  sanitizePlayerClaim,
  verifyPlayerToken,
} from './security';
import type { Env, RoomInitPayload } from './types';

export { MatchDO, MatchmakerDO, RoomDO };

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
  const claims = await verifyPlayerToken(token, env);
  return claims?.userId ?? null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const isWs = request.headers.get('Upgrade') === 'websocket';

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
      const parsed = await readBoundedJson<{ player?: unknown }>(request, 4096);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
      const claim = sanitizePlayerClaim(parsed.data.player ?? parsed.data);
      if (!claim) return jsonResponse({ error: 'Invalid player claim.' }, 400, request, env);
      const token = await issuePlayerToken(claim.userId, env);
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

    // Room sub-routes: /api/rooms/:code(/join|/leave|/ws)
    const roomMatch = /^\/api\/rooms\/([^/]+)(\/join|\/leave|\/ws)?$/.exec(url.pathname);
    if (roomMatch) {
      const code = sanitizeRoomCode(decodeURIComponent(roomMatch[1]!));
      if (!code) return jsonResponse({ error: 'Invalid room code.' }, 400, request, env);
      const sub = roomMatch[2] ?? '';
      const stub = env.ROOM.get(env.ROOM.idFromName(code));

      if (sub === '/ws' && isWs) {
        return stub.fetch(new Request('http://do/ws', request));
      }

      const userId = await requireAuthUser(request, env);
      if (!userId) return jsonResponse({ error: 'Bearer token required.' }, 401, request, env);

      if (!sub && request.method === 'GET') {
        const doRes = await stub.fetch('http://do/status');
        return forwardJson(doRes, request, env);
      }

      if (sub === '/leave' && request.method === 'POST') {
        const doRes = await stub.fetch('http://do/leave', {
          method: 'POST',
          headers: { 'X-Verified-User': userId },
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
      const matchId = sanitizeMatchId(decodeURIComponent(matchRoute[1]!));
      if (!matchId) return jsonResponse({ error: 'Invalid match ID.' }, 400, request, env);
      const action = matchRoute[2] ?? '';
      const stub = env.MATCH.get(env.MATCH.idFromName(matchId));

      if (action === '/ws' && isWs) {
        return stub.fetch(new Request('http://do/ws', request));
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
        const bodyText = await request.text();
        const doRes = await stub.fetch(`http://do${action}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Verified-User': userId,
          },
          body: bodyText || '{}',
        });
        return forwardJson(doRes, request, env);
      }
    }

    return jsonResponse({ error: 'Route not found.' }, 404, request, env);
  },
};
