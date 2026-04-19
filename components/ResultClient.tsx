import type {
  AstroSnapshot,
  BaziSnapshot,
  LightSummary,
  MbtiAxisScores,
  MbtiReport,
  MbtiProfile,
  TarotSpread,
  ZodiacSnapshot
} from "@/lib/schema";
import type { ResultEvidence } from "@/lib/result-evidence";

type BaseProfile = {
  title: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
};

type RecommendedTest = {
  slug: string;
  name: string;
  description: string;
};

type CommonPayload = {
  mode: "legacy" | "birth-driven";
  mbtiCode: string;
  mbtiAxisScores?: MbtiAxisScores;
  mbtiStability?: number;
  mbtiReport?: MbtiReport;
  zodiac: string;
  testName: string;
  testSlug: string;
  disclaimer: string;
  recommendedTests: RecommendedTest[];
  shareCode: string;
  createdAt: string;
};

export type LegacyResultPayload = CommonPayload & {
  mode: "legacy";
  comboTitle: string;
  profiles: {
    mbti: BaseProfile & {
      teamStyle: string;
      relationStyle: string;
    };
    zodiac: BaseProfile & {
      vibe: string;
    };
    tarot?: BaseProfile & {
      cardName: string;
      guidance: string;
    };
    bazi?: BaseProfile & {
      element: string;
      energy: string;
    };
    astro?: BaseProfile & {
      houseName: string;
      growthTip: string;
    };
  };
  combo: {
    communication: string;
    emotionTrigger: string;
    relationship: string;
    deepTalk: string;
  };
  careerProfile: {
    title: string;
    summary: string;
    suitedRoles: string[];
    workStyle: string;
    nextStep: string;
  };
  personalityInference: {
    title: string;
    summary: string;
    coreDrive: string;
    stressSignal: string;
    relationshipAdvice: string;
  };
  evidence: ResultEvidence;
};

export type BirthDrivenResultPayload = CommonPayload & {
  mode: "birth-driven";
  mbtiProfile: MbtiProfile;
  zodiacSnapshot: ZodiacSnapshot;
  baziSnapshot: BaziSnapshot;
  astroSnapshot: AstroSnapshot;
  tarotSpread: TarotSpread;
  lightSummary: LightSummary;
  birthTimeEstimated: boolean;
};

export type ResultPayload = LegacyResultPayload | BirthDrivenResultPayload;

type SampleCardData = {
  id: string;
  system: string;
  title: string;
  paragraphs: string[];
};

function SampleCard({ sample }: { sample: SampleCardData }) {
  return (
    <article className="apple-card result-sample-card">
      <p className="result-sample-kicker">样本 #{sample.id} · {sample.system}</p>
      <h2 className="result-sample-title">{sample.title}</h2>
      <div className="result-sample-body">
        {sample.paragraphs.map((paragraph, index) => (
          <p key={`${sample.system}-${index}`}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
}

function compactText(parts: Array<string | undefined | null>) {
  return parts.filter(Boolean) as string[];
}

function buildMbtiParagraphs(report?: MbtiReport, profile?: MbtiProfile) {
  if (report) {
    return compactText([
      report.subtitle,
      report.narratives.map((item) => item.summary).join(" "),
      report.keyChoices.length > 0
        ? `这份样本里最有力的选择线索是：${report.keyChoices
            .map((item) => `${item.tag}里的“${item.choiceText}”`)
            .slice(0, 3)
            .join("、")}。`
        : undefined,
      report.precisionNote
    ]);
  }

  if (!profile) {
    return ["这份样本暂时没有成功生成。"];
  }

  return compactText([
    profile.summary,
    `它把你写成一个在团队里倾向于“${profile.teamStyle}”，在关系里倾向于“${profile.relationStyle}”的人。`,
    `它看到的亮面是：${profile.strengths.join("、")}。它提醒你的地方是：${profile.blindSpots.join("、")}。`
  ]);
}

function buildBirthDrivenSamples(payload: BirthDrivenResultPayload): SampleCardData[] {
  const guidanceCard = payload.tarotSpread.cards.find((card) => card.position === "guidance");
  const currentCard = payload.tarotSpread.cards.find((card) => card.position === "current");
  const challengeCard = payload.tarotSpread.cards.find((card) => card.position === "challenge");

  return [
    {
      id: "01",
      system: "MBTI",
      title: payload.mbtiReport?.displayCode ?? payload.mbtiCode,
      paragraphs: buildMbtiParagraphs(payload.mbtiReport, payload.mbtiProfile)
    },
    {
      id: "02",
      system: "星座",
      title: payload.zodiacSnapshot.label,
      paragraphs: compactText([
        payload.zodiacSnapshot.summary,
        `它先看见的是一种“${payload.zodiacSnapshot.coreVibe}”的气质。关系里，它会这样写你：${payload.zodiacSnapshot.relationStyle}`,
        `在工作里，它更认同你会被这样的环境激活：${payload.zodiacSnapshot.workStyle}`
      ])
    },
    {
      id: "03",
      system: "塔罗",
      title: guidanceCard ? `${guidanceCard.name} · ${guidanceCard.orientationLabel}` : "现状 · 阻力 · 建议",
      paragraphs: compactText([
        payload.tarotSpread.summary,
        currentCard ? `现状这张牌写的是 ${currentCard.name}，它把眼下的状态落在“${currentCard.interpretation}”。` : undefined,
        challengeCard ? `阻力这张牌写的是 ${challengeCard.name}，它提醒你现在卡住你的，是“${challengeCard.interpretation}”。` : undefined,
        guidanceCard ? `建议这张牌写的是 ${guidanceCard.name}，它给你的方向是“${guidanceCard.interpretation}”。` : payload.tarotSpread.guidance
      ])
    },
    {
      id: "04",
      system: "八字",
      title: payload.baziSnapshot.dayMasterLabel,
      paragraphs: compactText([
        payload.baziSnapshot.summary,
        `它会反复把你写进“${payload.baziSnapshot.tenGodFocus}”这条线里。五行里更偏 ${payload.baziSnapshot.dominantElement}，较弱的是 ${payload.baziSnapshot.weakestElement}。`,
        `关系里，它提醒你：${payload.baziSnapshot.relationHint} 工作里，它更认同你适合：${payload.baziSnapshot.workHint}`,
        payload.birthTimeEstimated
          ? "你没有提供准确出生时间，这份八字样本按中午 12:00 估算，时柱细节会更宽一些。"
          : payload.baziSnapshot.note
      ])
    },
    {
      id: "05",
      system: "星盘",
      title: `太阳 ${payload.astroSnapshot.sunSign} · 上升 ${payload.astroSnapshot.risingSign}`,
      paragraphs: compactText([
        payload.astroSnapshot.summary,
        `它最在意你的驱动力和关系模式：${payload.astroSnapshot.coreDrive} ${payload.astroSnapshot.relationshipPattern}`,
        `在职业环境里，它更愿意这样描述你：${payload.astroSnapshot.workStyle} 成长提醒则是：${payload.astroSnapshot.growthTip}`,
        payload.birthTimeEstimated
          ? "你没有提供准确出生时间，这份星盘样本按中午 12:00 估算，上升与宫位只保留了更宽的轮廓。"
          : payload.astroSnapshot.note
      ])
    }
  ];
}

function buildLegacySamples(payload: LegacyResultPayload): SampleCardData[] {
  return [
    {
      id: "01",
      system: "MBTI",
      title: payload.mbtiReport?.displayCode ?? payload.mbtiCode,
      paragraphs: buildMbtiParagraphs(payload.mbtiReport, payload.profiles.mbti)
    },
    {
      id: "02",
      system: "星座",
      title: payload.zodiac,
      paragraphs: compactText([
        payload.profiles.zodiac.summary,
        `这份样本更在意它写下来的氛围：${payload.profiles.zodiac.vibe}`,
        `它看到的亮面是：${payload.profiles.zodiac.strengths.join("、")}。它提醒你的地方是：${payload.profiles.zodiac.blindSpots.join("、")}。`
      ])
    },
    {
      id: "03",
      system: "塔罗",
      title: payload.profiles.tarot?.cardName ?? "塔罗样本",
      paragraphs: compactText([
        payload.profiles.tarot?.summary,
        payload.profiles.tarot ? `它把方向感写成：${payload.profiles.tarot.guidance}` : "这份旧结果里没有保留完整的塔罗细节。"
      ])
    },
    {
      id: "04",
      system: "八字",
      title: payload.profiles.bazi?.title ?? "八字样本",
      paragraphs: compactText([
        payload.profiles.bazi?.summary,
        payload.profiles.bazi ? `这份样本写下来的能量关键词是：${payload.profiles.bazi.energy}` : "这份旧结果里没有保留完整的八字细节。"
      ])
    },
    {
      id: "05",
      system: "星盘",
      title: payload.profiles.astro?.houseName ?? "星盘样本",
      paragraphs: compactText([
        payload.profiles.astro?.summary,
        payload.profiles.astro ? `它最后留给你的句子是：${payload.profiles.astro.growthTip}` : "这份旧结果里没有保留完整的星盘细节。"
      ])
    }
  ];
}

function buildMbtiOnlySamples(payload: LegacyResultPayload): SampleCardData[] {
  return [
    {
      id: "01",
      system: "MBTI",
      title: payload.mbtiReport?.displayCode ?? payload.mbtiCode,
      paragraphs: buildMbtiParagraphs(payload.mbtiReport, payload.profiles.mbti)
    }
  ];
}

export function ResultClient({ payload }: { payload: ResultPayload }) {
  const isMbtiOnly = payload.testSlug === "quick-mbti";
  const samples = isMbtiOnly
    ? buildMbtiOnlySamples(payload as LegacyResultPayload)
    : payload.mode === "birth-driven"
      ? buildBirthDrivenSamples(payload)
      : buildLegacySamples(payload);

  return (
    <section className="result-shell">
      <div className="apple-card result-hero">
        <h1 className="result-hero-title">{isMbtiOnly ? "你的样本" : "你的五份样本"}</h1>
        <p className="result-hero-subtitle">
          {isMbtiOnly ? "一段独立的解读，来自一个体系。" : "五段独立的解读，来自五个不同的体系。"}
        </p>
      </div>

      <div className="result-sample-list">
        {samples.map((sample) => (
          <SampleCard key={`${sample.id}-${sample.system}`} sample={sample} />
        ))}
      </div>

      <div className="result-ending">
        <p className="result-ending-text">哪一段更像你——我都喜欢。</p>
      </div>
    </section>
  );
}
