import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FEATURE_EXPLAINERS,
  FEATURE_EXPLAINER_IDS,
  getFeatureExplainerById,
  persistFeatureExplainerSeenLocal,
  readSeenFeatureExplainers,
  resolveFeatureExplainerInteraction,
  type FeatureExplainerId,
  type MinimalStorage,
} from '../src/shared/featureExplainers';
import { DAILY_ANNOUNCER_IDS } from '../src/shared/voices';
import { SKIPPED_LEGACY_VOICE_IDS, VOICE_LINES_TO_RECORD } from '../src/shared/voiceCatalog';
import { SoundEngine } from '../src/client/engine/soundEngine';

function makeMemoryStorage(): MinimalStorage & { dump(): Record<string, string> } {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe('AtoZ v0.0.30 — First-tap feature explainers & cleaner Home', () => {

  it('shows explainer card on first tap only and skips it on subsequent taps', () => {
    const storage = makeMemoryStorage();
    const initialSeen = readSeenFeatureExplainers({ storage, userId: 'u_1' });
    expect(initialSeen.dojo).toBe(false);

    // First tap EVER: shows card, plays audio, marks seen
    const firstTap = resolveFeatureExplainerInteraction({
      featureId: 'dojo',
      seenMap: initialSeen,
      soundMuted: false,
    });
    expect(firstTap.showCard).toBe(true);
    expect(firstTap.playAudio).toBe(true);
    expect(firstTap.markSeen).toBe(true);
    expect(firstTap.feature.name).toBe('Bot Dojo');

    // Persist seen state
    persistFeatureExplainerSeenLocal('dojo', storage, 'u_1');
    const afterSeen = readSeenFeatureExplainers({ storage, userId: 'u_1' });
    expect(afterSeen.dojo).toBe(true);

    // Second tap: does NOT show card again, does NOT play audio
    const secondTap = resolveFeatureExplainerInteraction({
      featureId: 'dojo',
      seenMap: afterSeen,
      soundMuted: false,
    });
    expect(secondTap.showCard).toBe(false);
    expect(secondTap.playAudio).toBe(false);
    expect(secondTap.markSeen).toBe(false);
  });

  it('replays explainer any time via "?" button even after seen', () => {
    const seenMap: Record<FeatureExplainerId, boolean> = {
      ranked: true,
      invite: true,
      challenges: true,
      dojo: true,
      sprint: true,
      cup: true,
      rankings: true,
      career: true,
    };

    const replay = resolveFeatureExplainerInteraction({
      featureId: 'ranked',
      seenMap,
      soundMuted: false,
      isReplay: true,
    });
    expect(replay.showCard).toBe(true);
    expect(replay.playAudio).toBe(true);
    expect(replay.markSeen).toBe(false);
    expect(replay.feature.explainerClipId).toBe('explain_feature_ranked');
  });

  it('persists seen state in localStorage per user and falls back cleanly for guests', () => {
    const userStorage = makeMemoryStorage();
    persistFeatureExplainerSeenLocal('ranked', userStorage, 'p_alice');
    const aliceSeen = readSeenFeatureExplainers({
      serverSeen: undefined,
      storage: userStorage,
      userId: 'p_alice',
    });
    expect(aliceSeen.ranked).toBe(true);
    expect(aliceSeen.invite).toBe(false);

    const bobSeen = readSeenFeatureExplainers({
      serverSeen: undefined,
      storage: userStorage,
      userId: 'p_bob',
    });
    expect(bobSeen.ranked).toBe(false);

    // Guest fallback via localStorage
    const guestStorage = makeMemoryStorage();
    persistFeatureExplainerSeenLocal('career', guestStorage, null);
    const guestSeen = readSeenFeatureExplainers({
      serverSeen: undefined,
      storage: guestStorage,
      userId: null,
    });
    expect(guestSeen.career).toBe(true);
    expect(guestSeen.rankings).toBe(false);
  });

  it('shows card with text only (no voice playback) when sound is muted', async () => {
    const mutedDecision = resolveFeatureExplainerInteraction({
      featureId: 'sprint',
      seenMap: {},
      soundMuted: true,
    });
    expect(mutedDecision.showCard).toBe(true);
    expect(mutedDecision.playAudio).toBe(false);
    expect(mutedDecision.markSeen).toBe(true);
    expect(mutedDecision.feature.explainerScript).toContain('Solo Sprint');

    const mutedReplay = resolveFeatureExplainerInteraction({
      featureId: 'sprint',
      seenMap: { sprint: true },
      soundMuted: true,
      isReplay: true,
    });
    expect(mutedReplay.showCard).toBe(true);
    expect(mutedReplay.playAudio).toBe(false);

    // SoundEngine also refuses audio playback when masterMuted is true
    const engine = new SoundEngine();
    engine.configureMix({
      masterMuted: true,
      musicEnabled: false,
      voiceEnabled: true,
      captionsEnabled: true,
    });
    const outcome = await engine.playFeatureExplainer('sprint');
    expect(outcome.ok).toBe(false);
    expect(outcome.error).toBe('muted');
    expect(outcome.caption).toBe(getFeatureExplainerById('sprint')!.explainerScript);
  });

  it('reuses explain_cup_daily for Daily Cup and verifies all 8 features in manifest.json under 10s', () => {
    expect(FEATURE_EXPLAINERS).toHaveLength(8);
    expect(FEATURE_EXPLAINER_IDS).toEqual([
      'ranked',
      'invite',
      'challenges',
      'dojo',
      'sprint',
      'cup',
      'rankings',
      'career',
    ]);

    const cup = getFeatureExplainerById('cup');
    expect(cup).toBeDefined();
    expect(cup!.explainerClipId).toBe('explain_cup_daily');
    expect(cup!.reusesRuleClip).toBe(true);

    const manifestPath = path.resolve(process.cwd(), 'public', 'audio', 'voice', 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      entries: Array<{
        characterId: string;
        category: string;
        caption: string;
        durationMs: number;
        available: boolean;
      }>;
    };

    for (const feature of FEATURE_EXPLAINERS) {
      for (const charId of DAILY_ANNOUNCER_IDS) {
        const hit = manifest.entries.find(
          (e) =>
            e.characterId === charId &&
            e.category === feature.explainerClipId &&
            e.available
        );
        expect(hit, `Missing ${feature.explainerClipId} for ${charId}`).toBeDefined();
        expect(hit!.durationMs).toBeLessThanOrEqual(10_000);
        expect(feature.explainerScript.toLowerCase()).not.toMatch(/reddit|subreddit/);
      }
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps Home daily boards upfront to 1v1 and Solo with Twist, Troll and Cup collapsed in More', () => {
    const homeSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src', 'client', 'views', 'HomeView.tsx'),
      'utf8'
    );
    expect(homeSource).toContain("const [moreOpen, setMoreOpen] = useState(false)");
    expect(homeSource).toContain('data-testid="home-more-toggle"');
    expect(homeSource).toContain('data-testid="home-more-content"');
    expect(homeSource).toContain('data-testid="today-podium-switch"');
    expect(homeSource).toContain('Twist, Troll &amp; Daily Cup');
  });

  it('skips legacy explain_feature_ranked audio across all announcers and falls back to Quick Match captions + TO RECORD', async () => {
    const ranked = getFeatureExplainerById('ranked')!;
    expect(ranked.explainerScript).toBe(
      'Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks.'
    );
    expect(ranked.explainerScript.toLowerCase()).not.toMatch(/reddit/);

    for (const charId of DAILY_ANNOUNCER_IDS) {
      expect(SKIPPED_LEGACY_VOICE_IDS.has(`${charId}:explain_feature_ranked:1`)).toBe(true);
    }

    const toRecordEntry = VOICE_LINES_TO_RECORD.find((e) => e.id === 'explain_feature_ranked');
    expect(toRecordEntry).toEqual({
      id: 'explain_feature_ranked',
      status: 'TO RECORD',
      text: ranked.explainerScript,
    });

    const manifestPath = path.resolve(process.cwd(), 'public', 'audio', 'voice', 'manifest.json');
    const realManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const fetchedUrls: string[] = [];

    vi.stubGlobal('document', { baseURI: 'https://atoz.local/game.html' });
    vi.stubGlobal('window', { location: { href: 'https://atoz.local/game.html' } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        fetchedUrls.push(url);
        return {
          ok: true,
          status: 200,
          json: async () => realManifest,
        } as Response;
      })
    );

    const engine = new SoundEngine();
    engine.configureMix({
      masterMuted: false,
      musicEnabled: false,
      voiceEnabled: true,
      voiceVolume: 0.9,
      captionsEnabled: true,
    });

    for (const charId of DAILY_ANNOUNCER_IDS) {
      engine.setActiveAnnouncer(charId);
      const states: string[] = [];
      const reasons: Array<string | undefined> = [];
      const outcome = await engine.playFeatureExplainer('ranked', {
        suppressCaption: true,
        onPlaybackState: (state, reason) => {
          states.push(state);
          reasons.push(reason);
        },
      });
      expect(outcome.ok).toBe(false);
      expect(outcome.error).toBe('missing_feature_explainer_clip');
      expect(outcome.caption).toBe(ranked.explainerScript);
      expect(states).toEqual(['loading', 'fallback']);
      expect(reasons[1]).toBe('missing_feature_explainer_clip');
    }

    expect(fetchedUrls).toEqual(['https://atoz.local/audio/voice/manifest.json']);
  });
});
