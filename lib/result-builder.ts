import {
  buildCareerProfile,
  buildPersonalityInference,
  evaluateComboRule
} from "./engine";
import { normalizeMbtiAxisScores } from "./mbti-doc";
import { getZodiacLabel } from "./labels";
import type { EvalConfig, StoredResult } from "./schema";

export function hydrateStoredResult(config: EvalConfig, stored: StoredResult) {
  const mbtiProfile = config.mbtiProfiles[stored.response.mbtiCode];
  if (!mbtiProfile) {
    return null;
  }

  if (
    stored.response.zodiacSnapshot &&
    stored.response.baziSnapshot &&
    stored.response.astroSnapshot &&
    stored.response.tarotSpread &&
    stored.response.lightSummary
  ) {
    const normalizedAxisScores = normalizeMbtiAxisScores(stored.response.mbtiAxisScores);
    return {
      mode: "birth-driven" as const,
      mbtiProfile,
      mbtiAxisScores: normalizedAxisScores,
      mbtiStability: stored.response.mbtiStability,
      mbtiReport: stored.response.mbtiReport,
      zodiacSnapshot: stored.response.zodiacSnapshot,
      baziSnapshot: stored.response.baziSnapshot,
      astroSnapshot: stored.response.astroSnapshot,
      tarotSpread: stored.response.tarotSpread,
      lightSummary: stored.response.lightSummary,
      birthTimeEstimated: stored.response.birthTimeEstimated ?? false
    };
  }

  const zodiacProfile = config.zodiacProfiles[stored.response.zodiac];
  const comboProfile = evaluateComboRule(
    config,
    stored.response.mbtiCode,
    stored.response.zodiac,
    stored.abVariant
  );
  const tarotProfile = stored.response.tarotKey
    ? config.tarotProfiles?.[stored.response.tarotKey]
    : undefined;
  const baziProfile = stored.response.baziKey
    ? config.baziProfiles?.[stored.response.baziKey]
    : undefined;
  const astroProfile = stored.response.astroKey
    ? config.astroProfiles?.[stored.response.astroKey]
    : undefined;

  if (!zodiacProfile || !comboProfile) {
    return null;
  }

  const normalizedAxisScores = normalizeMbtiAxisScores(stored.response.mbtiAxisScores);

  const careerProfile = buildCareerProfile({
    mbtiCode: stored.response.mbtiCode,
    mbtiProfile,
    zodiacProfile,
    tarotProfile,
    baziProfile,
    astroKey: stored.response.astroKey,
    astroProfile
  });

  const personalityInference = buildPersonalityInference({
    mbtiCode: stored.response.mbtiCode,
    zodiacLabel: getZodiacLabel(stored.response.zodiac),
    mbtiProfile,
    zodiacProfile,
    comboProfile,
    tarotProfile,
    baziProfile,
    astroProfile
  });

  return {
    mode: "legacy" as const,
    mbtiProfile,
    mbtiAxisScores: normalizedAxisScores,
    mbtiStability: stored.response.mbtiStability,
    mbtiReport: stored.response.mbtiReport,
    zodiacProfile,
    tarotProfile,
    baziProfile,
    astroProfile,
    comboProfile,
    careerProfile,
    personalityInference
  };
}
