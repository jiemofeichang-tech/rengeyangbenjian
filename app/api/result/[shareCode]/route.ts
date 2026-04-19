import { NextResponse } from "next/server";
import { getConfigOrFail } from "@/lib/config-store";
import { getZodiacLabel } from "@/lib/labels";
import { getMbtiDocConvenienceFields } from "@/lib/mbti-doc";
import { buildResultEvidence } from "@/lib/result-evidence";
import { hydrateStoredResult } from "@/lib/result-builder";
import { deleteResultByCode, getResultByCode } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const params = await context.params;
  const stored = await getResultByCode(params.shareCode);
  if (!stored) {
    return NextResponse.json({ error: "结果不存在" }, { status: 404 });
  }

  const config = await getConfigOrFail();
  const hydrated = hydrateStoredResult(config, stored);

  if (!hydrated) {
    return NextResponse.json({ error: "结果数据无效" }, { status: 500 });
  }

  const recommendedTests = config.tests
    .filter((item) => item.slug !== stored.testSlug && item.active)
    .slice(0, 1)
    .map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.description
    }));

  if (hydrated.mode === "birth-driven") {
    return NextResponse.json({
      mode: "birth-driven",
      shareCode: stored.shareCode,
      testSlug: stored.testSlug,
      createdAt: stored.createdAt,
      abVariant: stored.abVariant,
      mbtiCode: stored.response.mbtiCode,
      mbtiAxisScores: hydrated.mbtiAxisScores,
      mbtiStability: stored.response.mbtiStability,
      mbtiReport: hydrated.mbtiReport,
      zodiac: stored.response.zodiac,
      zodiacLabel: getZodiacLabel(stored.response.zodiac),
      resultId: stored.response.resultId,
      disclaimer: config.disclaimer,
      recommendedTests,
      mbtiProfile: hydrated.mbtiProfile,
      zodiacSnapshot: hydrated.zodiacSnapshot,
      baziSnapshot: hydrated.baziSnapshot,
      astroSnapshot: hydrated.astroSnapshot,
      tarotSpread: hydrated.tarotSpread,
      lightSummary: hydrated.lightSummary,
      birthTimeEstimated: hydrated.birthTimeEstimated,
      ...(hydrated.mbtiReport ? getMbtiDocConvenienceFields(hydrated.mbtiReport) : {})
    });
  }

  return NextResponse.json({
    mode: "legacy",
    shareCode: stored.shareCode,
    testSlug: stored.testSlug,
    createdAt: stored.createdAt,
    abVariant: stored.abVariant,
    mbtiCode: stored.response.mbtiCode,
    mbtiAxisScores: hydrated.mbtiAxisScores,
    mbtiStability: stored.response.mbtiStability,
    mbtiReport: hydrated.mbtiReport,
    zodiac: stored.response.zodiac,
    zodiacLabel: getZodiacLabel(stored.response.zodiac),
    resultId: stored.response.resultId,
    comboTitle: hydrated.comboProfile.title,
    comboProfile: hydrated.comboProfile,
    recommendedTests,
    disclaimer: config.disclaimer,
    evidence: buildResultEvidence(config, stored),
    profiles: {
      mbti: hydrated.mbtiProfile,
      zodiac: hydrated.zodiacProfile,
      tarot: hydrated.tarotProfile,
      bazi: hydrated.baziProfile,
      astro: hydrated.astroProfile
    },
    careerProfile: hydrated.careerProfile,
    personalityInference: hydrated.personalityInference,
    ...(hydrated.mbtiReport ? getMbtiDocConvenienceFields(hydrated.mbtiReport) : {})
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const params = await context.params;
  const deleted = await deleteResultByCode(params.shareCode);

  if (!deleted) {
    return NextResponse.json({ error: "结果不存在" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
