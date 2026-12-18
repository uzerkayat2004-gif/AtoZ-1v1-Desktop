import { DurableObject } from 'cloudflare:workers';
import { getUtcDayKey, isValidDayKey } from '../../src/shared/calendar';
import { normalizeChallengeJoinCode } from '../../src/shared/shareLinks';
import type {
  CustomChallenge,
  CustomChallengeEntry,
  CustomChallengeParticipant,
  KeyLogEntry,
  RaceInputMode,
} from '../../src/shared/types';
import { describeValidationRejection, validateKeyLog } from '../../src/shared/validation';
import { internalJson, readBoundedJson } from './security';
import type { Env } from './types';

const MAX_CHALLENGE_TTL_MS = 35 * 86_400_000;

function sanitizePlainText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function cleanUsername(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw
    .trim()
    .replace(/^u\/+/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
  return cleaned || 'Player';
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export class ChallengeDO extends DurableObject<Env> {
  private schemaReady = false;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  private get sql(): SqlStorage {
    return this.ctx.storage.sql;
  }

  private ensureSchema(): void {
    if (this.schemaReady) return;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS custom_challenges (
        id TEXT PRIMARY KEY,
        join_code TEXT UNIQUE NOT NULL,
        host_user_id TEXT NOT NULL,
        day_key TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_custom_challenges_host
        ON custom_challenges (host_user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_custom_challenges_created
        ON custom_challenges (created_at DESC);
    `);
    this.schemaReady = true;
  }

  private getChallengeByIdOrCode(rawKey: string): CustomChallenge | null {
    this.ensureSchema();
    const raw = rawKey.trim();
    if (!raw) return null;
    const code = normalizeChallengeJoinCode(raw);
    const rows = this.sql
      .exec<{ payload_json: string }>(
        'SELECT payload_json FROM custom_challenges WHERE id = ? OR join_code = ? LIMIT 1',
        raw,
        code
      )
      .toArray();
    const row = rows[0];
    if (!row?.payload_json) return null;
    try {
      return JSON.parse(row.payload_json) as CustomChallenge;
    } catch {
      return null;
    }
  }

  private saveNormalizedChallenge(
    challenge: CustomChallenge,
    authedUserId: string
  ):
    | { ok: true; challenge: CustomChallenge }
    | { ok: false; status: number; error: string } {
    this.ensureSchema();
    const joinCode = normalizeChallengeJoinCode(challenge.joinCode ?? '');
    if (!joinCode || joinCode.length < 4) {
      return { ok: false, status: 400, error: 'Invalid joinCode.' };
    }
    const cleanId = sanitizePlainText(challenge.id, 80);
    if (cleanId.length < 4) {
      return { ok: false, status: 400, error: 'Invalid challenge id.' };
    }

    const existingRows = this.sql
      .exec<{ id: string; join_code: string; host_user_id: string }>(
        'SELECT id, join_code, host_user_id FROM custom_challenges WHERE id = ? OR join_code = ? LIMIT 1',
        cleanId,
        joinCode
      )
      .toArray();
    const existing = existingRows[0];
    if (existing) {
      if (existing.host_user_id !== authedUserId) {
        return { ok: false, status: 403, error: 'You cannot overwrite another player challenge.' };
      }
      if (existing.id !== cleanId) {
        return { ok: false, status: 409, error: 'That challenge join code is already in use.' };
      }
    }

    const now = Date.now();
    const createdAt =
      typeof challenge.createdAt === 'number' &&
      Number.isFinite(challenge.createdAt) &&
      challenge.createdAt > now - 365 * 86_400_000 &&
      challenge.createdAt <= now + 60_000
        ? Math.round(challenge.createdAt)
        : now;
    const dayKey =
      typeof challenge.dayKey === 'string' && isValidDayKey(challenge.dayKey)
        ? challenge.dayKey
        : getUtcDayKey(createdAt, null);
    const hasExpiry = challenge.expiresAt !== null && challenge.expiresAt !== undefined;
    const rawExpires =
      hasExpiry && typeof challenge.expiresAt === 'number' && Number.isFinite(challenge.expiresAt)
        ? Math.round(challenge.expiresAt)
        : createdAt + MAX_CHALLENGE_TTL_MS;
    const dbExpiresAt = Math.min(createdAt + MAX_CHALLENGE_TTL_MS, Math.max(now + 60_000, rawExpires));
    const expiresAt = hasExpiry ? dbExpiresAt : null;

    const safeSeq = Array.isArray(challenge.sequence)
      ? challenge.sequence
          .filter((ch): ch is string => typeof ch === 'string' && /^[A-Z]$/.test(ch))
          .slice(0, 120)
      : [];
    if (safeSeq.length === 0) {
      return { ok: false, status: 400, error: 'Challenge sequence is required.' };
    }

    const safePostUrl =
      typeof challenge.postUrl === 'string' && /^https?:\/\//i.test(challenge.postUrl.trim())
        ? challenge.postUrl.trim().slice(0, 300)
        : null;

    const normalized: CustomChallenge = {
      ...challenge,
      id: cleanId,
      hostUserId: authedUserId,
      hostUsername: cleanUsername(challenge.hostUsername),
      hostAvatarUrl: null,
      postUrl: safePostUrl,
      joinCode,
      dayKey,
      createdAt,
      expiresAt,
      ruleLabel: sanitizePlainText(challenge.ruleLabel, 60, 'Custom Sprint'),
      ruleDescription: sanitizePlainText(challenge.ruleDescription, 180, ''),
      ...(challenge.customTitle ? { customTitle: sanitizePlainText(challenge.customTitle, 80) } : {}),
      ...(challenge.customDescription
        ? { customDescription: sanitizePlainText(challenge.customDescription, 220) }
        : {}),
      sequence: safeSeq,
      limitMs: clampInt(challenge.limitMs, 2000, 120_000, 30_000),
    };

    this.sql.exec(
      `INSERT INTO custom_challenges (id, join_code, host_user_id, day_key, payload_json, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         payload_json = excluded.payload_json,
         expires_at = excluded.expires_at`,
      normalized.id,
      joinCode,
      normalized.hostUserId,
      dayKey,
      JSON.stringify(normalized),
      createdAt,
      dbExpiresAt
    );

    return { ok: true, challenge: normalized };
  }

  override async fetch(request: Request): Promise<Response> {
    this.ensureSchema();
    const url = new URL(request.url);
    const callerId = request.headers.get('X-Verified-User')?.trim() || '';

    if (url.pathname === '/challenges' && request.method === 'POST') {
      if (!callerId) return internalJson({ error: 'Verified user required.' }, 401);
      const parsed = await readBoundedJson<{ challenge?: CustomChallenge }>(request, 32768);
      if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);
      const ch = parsed.data.challenge;
      if (!ch || !ch.id || !ch.joinCode || ch.hostUserId !== callerId) {
        return internalJson({ error: 'Invalid challenge payload.' }, 400);
      }
      const saved = this.saveNormalizedChallenge(ch, callerId);
      if (!saved.ok) {
        return internalJson({ error: saved.error }, saved.status);
      }
      return internalJson({ challenge: saved.challenge }, 201);
    }

    if (url.pathname === '/challenges/mine' && request.method === 'GET') {
      if (!callerId) return internalJson({ error: 'Verified user required.' }, 401);
      const rows = this.sql
        .exec<{ payload_json: string }>(
          'SELECT payload_json FROM custom_challenges ORDER BY created_at DESC LIMIT 80'
        )
        .toArray();
      const challenges: CustomChallenge[] = [];
      for (const row of rows) {
        try {
          const ch = JSON.parse(row.payload_json) as CustomChallenge;
          if (ch.hostUserId === callerId || Boolean(ch.participants?.[callerId])) {
            challenges.push(ch);
            if (challenges.length >= 30) break;
          }
        } catch {
          // Ignore malformed rows
        }
      }
      return internalJson({ challenges });
    }

    const challengeMatch = /^\/challenges\/([^/]+)(\/attempt)?$/.exec(url.pathname);
    if (challengeMatch) {
      const key = decodeURIComponent(challengeMatch[1]!).trim();
      const sub = challengeMatch[2] ?? '';

      if (!sub && request.method === 'GET') {
        const challenge = this.getChallengeByIdOrCode(key);
        if (!challenge) return internalJson({ error: 'Challenge not found.' }, 404);
        return internalJson({ challenge });
      }

      if (sub === '/attempt' && request.method === 'POST') {
        if (!callerId) return internalJson({ error: 'Verified user required.' }, 401);
        const existing = this.getChallengeByIdOrCode(key);
        if (!existing) return internalJson({ error: 'Challenge not found.' }, 404);

        const parsed = await readBoundedJson<{
          entry?: CustomChallengeEntry;
          participant?: CustomChallengeParticipant;
          keyLog?: KeyLogEntry[];
          inputMode?: RaceInputMode;
          falseStarted?: boolean;
        }>(request, 32768);
        if (!parsed.ok) return internalJson({ error: parsed.error }, parsed.status);

        const updated: CustomChallenge = { ...existing };
        const now = Date.now();
        let validatedMs: number | null = null;
        let validatedAccuracy = 100;

        if (parsed.data.entry) {
          const ent = parsed.data.entry;
          if (ent.userId !== callerId) {
            return internalJson({ error: 'Entry user does not match token.' }, 403);
          }
          if (ent.bestTimeMs !== null) {
            const effectiveKeyLog =
              Array.isArray(parsed.data.keyLog) && parsed.data.keyLog.length > 0
                ? parsed.data.keyLog
                : Array.isArray(ent.keyLog) && ent.keyLog.length > 0
                  ? ent.keyLog
                  : null;
            if (!effectiveKeyLog) {
              return internalJson(
                { error: 'Verified keystroke log is required for completed challenge attempts.' },
                400
              );
            }
            const lastT = effectiveKeyLog[effectiveKeyLog.length - 1]?.[1] ?? 0;
            const firstT = effectiveKeyLog[0]?.[1] ?? 0;
            const check = validateKeyLog({
              keyLog: effectiveKeyLog,
              expectedLength: existing.sequence.length,
              startedAtMs: Math.max(0, now - Math.max(lastT, firstT)),
              serverNowMs: now,
              falseStarted: Boolean(parsed.data.falseStarted),
              clickOnly: Boolean(existing.clickOnly || existing.mirrored),
              ...(parsed.data.inputMode ? { inputMode: parsed.data.inputMode } : {}),
            });
            if (!check.valid) {
              return internalJson({ error: describeValidationRejection(check.reason) }, 400);
            }
            if (check.flaggedUnverified) {
              return internalJson({ error: 'Attempt flagged as unverified and not posted.' }, 400);
            }
            if (existing.suddenDeath && check.mistakesInLog > 0) {
              return internalJson({ error: 'Sudden Death challenge requires zero mistakes.' }, 400);
            }
            if (check.timeMs === null || check.timeMs > existing.limitMs + 1500) {
              return internalJson({ error: 'Attempt exceeded the challenge time limit.' }, 400);
            }
            validatedMs = check.timeMs;
            validatedAccuracy = check.accuracyPct;
          }

          const cleanEntry: CustomChallengeEntry = {
            ...ent,
            userId: callerId,
            avatarUrl: null,
            bestTimeMs: validatedMs,
            completed: validatedMs !== null,
            beatHost: Boolean(
              validatedMs !== null &&
                existing.hostTimeMs !== null &&
                validatedMs < existing.hostTimeMs
            ),
            accuracyPct: validatedMs !== null ? validatedAccuracy : ent.accuracyPct,
            updatedAt: now,
          };

          const prevList = updated.entries ?? [];
          const others = prevList.filter((e) => e.userId !== callerId);
          const prevMine = prevList.find((e) => e.userId === callerId);
          const bestMine =
            prevMine &&
            prevMine.bestTimeMs !== null &&
            (cleanEntry.bestTimeMs === null || prevMine.bestTimeMs <= cleanEntry.bestTimeMs)
              ? {
                  ...prevMine,
                  updatedAt: now,
                }
              : cleanEntry;
          updated.entries = [...others, bestMine].slice(-200);
          if (existing.hostUserId === callerId && bestMine.bestTimeMs !== null) {
            if (updated.hostTimeMs === null || bestMine.bestTimeMs < updated.hostTimeMs) {
              updated.hostTimeMs = bestMine.bestTimeMs;
            }
          }
        }

        if (parsed.data.participant && parsed.data.participant.userId === callerId) {
          updated.participants = {
            ...(updated.participants ?? {}),
            [callerId]: {
              ...parsed.data.participant,
              userId: callerId,
              avatarUrl: null,
            },
          };
        }

        const saved = this.saveNormalizedChallenge(updated, existing.hostUserId);
        if (!saved.ok) {
          return internalJson({ error: saved.error }, saved.status);
        }
        return internalJson({ challenge: saved.challenge });
      }
    }

    return internalJson({ error: 'Not found' }, 404);
  }
}
