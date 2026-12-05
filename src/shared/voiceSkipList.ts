/**
 * Legacy audio sprite clip IDs skipped at runtime because the pre-rendered
 * Deepgram tracks reference the old platform host.
 */
export const SKIPPED_LEGACY_VOICE_IDS: ReadonlySet<string> = new Set([
  'kai:explain_feature_ranked:1',
  'vex:hype_rank1:2',
  'vex:welcome_first_visit:1',
  'vex:cup_ceremony_winner:1',
  'vex:explain_feature_ranked:1',
  'rex:explain_feature_ranked:1',
  'jade:hype_rank1:3',
  'jade:explain_feature_ranked:1',
  'koa:explain_feature_ranked:1',
  'sunny:explain_feature_ranked:1',
]);

export function isSkippedLegacyVoiceId(id: string | null | undefined): boolean {
  return Boolean(id && SKIPPED_LEGACY_VOICE_IDS.has(id));
}
