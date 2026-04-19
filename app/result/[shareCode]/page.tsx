import type { Metadata } from "next";
import { ResultClient, type ResultPayload } from "@/components/ResultClient";
import { getConfigOrFail } from "@/lib/config-store";
import { getZodiacLabel } from "@/lib/labels";
import { buildResultEvidence } from "@/lib/result-evidence";
import { hydrateStoredResult } from "@/lib/result-builder";
import { getResultByCode } from "@/lib/storage";

const brandTitle = "人格样本间";
const resultDescription = "五段独立的解读，来自五个不同的体系。";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: brandTitle,
    description: resultDescription,
    openGraph: {
      title: brandTitle,
      description: resultDescription
    },
    twitter: {
      card: "summary_large_image",
      title: brandTitle,
      description: resultDescription
    }
  };
}

export default async function ResultPage({
  params
}: {
  params: Promise<{ shareCode: string }>;
}) {
  const { shareCode } = await params;
  const stored = await getResultByCode(shareCode);

  if (!stored) {
    return <div className="text-sm text-slate-600">结果不存在，请检查结果码是否正确。</div>;
  }

  const config = await getConfigOrFail();
  const test = config.tests.find((item) => item.slug === stored.testSlug);
  const hydrated = hydrateStoredResult(config, stored);

  if (!test || !hydrated) {
    return <div className="text-sm text-slate-600">结果数据异常，请稍后再试。</div>;
  }

  const recommendedTests = config.tests
    .filter((item) => item.slug !== stored.testSlug && item.active)
    .slice(0, 1)
    .map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.description
    }));

  const payload: ResultPayload =
    hydrated.mode === "birth-driven"
      ? {
          mode: "birth-driven",
          mbtiCode: stored.response.mbtiCode,
          mbtiAxisScores: hydrated.mbtiAxisScores,
          mbtiStability: stored.response.mbtiStability,
          mbtiReport: hydrated.mbtiReport,
          zodiac: getZodiacLabel(stored.response.zodiac),
          testName: test.name,
          testSlug: stored.testSlug,
          disclaimer: config.disclaimer,
          recommendedTests,
          shareCode: stored.shareCode,
          createdAt: stored.createdAt,
          mbtiProfile: hydrated.mbtiProfile,
          zodiacSnapshot: hydrated.zodiacSnapshot,
          baziSnapshot: hydrated.baziSnapshot,
          astroSnapshot: hydrated.astroSnapshot,
          tarotSpread: hydrated.tarotSpread,
          lightSummary: hydrated.lightSummary,
          birthTimeEstimated: hydrated.birthTimeEstimated
        }
      : {
          mode: "legacy",
          mbtiCode: stored.response.mbtiCode,
          mbtiAxisScores: hydrated.mbtiAxisScores,
          mbtiStability: stored.response.mbtiStability,
          mbtiReport: hydrated.mbtiReport,
          zodiac: getZodiacLabel(stored.response.zodiac),
          testName: test.name,
          testSlug: stored.testSlug,
          disclaimer: config.disclaimer,
          recommendedTests,
          shareCode: stored.shareCode,
          createdAt: stored.createdAt,
          comboTitle: hydrated.comboProfile.title,
          profiles: {
            mbti: hydrated.mbtiProfile,
            zodiac: hydrated.zodiacProfile,
            tarot: hydrated.tarotProfile,
            bazi: hydrated.baziProfile,
            astro: hydrated.astroProfile
          },
          combo: {
            communication: hydrated.comboProfile.communication,
            emotionTrigger: hydrated.comboProfile.emotionTrigger,
            relationship: hydrated.comboProfile.relationship,
            deepTalk: hydrated.comboProfile.deepTalk
          },
          careerProfile: hydrated.careerProfile,
          personalityInference: hydrated.personalityInference,
          evidence: buildResultEvidence(config, stored)
        };

  return <ResultClient payload={payload} />;
}
