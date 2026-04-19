import Link from "next/link";
import { getConfigOrFail } from "@/lib/config-store";
import { getZodiacLabel } from "@/lib/labels";
import { hydrateStoredResult } from "@/lib/result-builder";
import { getResultByCode } from "@/lib/storage";

type SearchParams = {
  a?: string;
  b?: string;
};

function buildCompareSummary(
  testName: string,
  shareCode: string,
  mbtiCode: string,
  zodiacLabel: string,
  hydrated: NonNullable<ReturnType<typeof hydrateStoredResult>>
) {
  const mbtiHeadline = hydrated.mbtiReport
    ? `${hydrated.mbtiReport.displayCode} · ${hydrated.mbtiReport.subtitle}`
    : mbtiCode;
  const mbtiLine =
    typeof hydrated.mbtiStability === "number"
      ? `MBTI：${mbtiHeadline} · 稳定度 ${hydrated.mbtiStability}/100`
      : `MBTI：${mbtiHeadline}`;

  if (hydrated.mode === "birth-driven") {
    return {
      headline: hydrated.lightSummary.title,
      lines: [
        mbtiLine,
        `太阳星座：${zodiacLabel}`,
        `八字：${hydrated.baziSnapshot.dayMasterLabel}`,
        `星盘：太阳 ${hydrated.astroSnapshot.sunSign} / 上升 ${hydrated.astroSnapshot.risingSign}`,
        `塔罗：${hydrated.tarotSpread.cards
          .map((card) => `${card.positionLabel}${card.name}`)
          .join("、")}`,
        `工作环境：${hydrated.lightSummary.workStyle}`
      ],
      relation: hydrated.mbtiReport?.keyChoices[0]?.interpretation ?? hydrated.lightSummary.relationshipThread,
      modeLabel: "五份样本测试"
    };
  }

  if (hydrated.mbtiReport) {
    return {
      headline: `${hydrated.mbtiReport.displayCode} · ${hydrated.mbtiReport.subtitle}`,
      lines: [
        mbtiLine,
        ...hydrated.mbtiReport.narratives.slice(0, 2).map((item) => `${item.label}：${item.summary}`),
        hydrated.mbtiReport.precisionNote ?? "结果结构：四维解读 + 3 个关键选择"
      ],
      relation: hydrated.mbtiReport.keyChoices[0]?.interpretation ?? "这次没有足够鲜明的关键选择。",
      modeLabel: "文档版 MBTI"
    };
  }

  return {
    headline: hydrated.comboProfile.title,
    lines: [
      mbtiLine,
      `星座：${zodiacLabel}`,
      `沟通偏好：${hydrated.comboProfile.communication}`,
      `关系互动：${hydrated.comboProfile.relationship}`,
      `职业参考：${hydrated.careerProfile.title}`,
      `性格观察：${hydrated.personalityInference.title}`
    ],
    relation: hydrated.personalityInference.relationshipAdvice,
    modeLabel: "旧版结果"
  };
}

function ResultCard({
  title,
  testName,
  shareCode,
  summary
}: {
  title: string;
  testName: string;
  shareCode: string;
  summary: ReturnType<typeof buildCompareSummary>;
}) {
  return (
    <div className="apple-card">
      <p className="text-sm text-slate-500">{title}</p>
      <h2 className="mt-1 text-xl font-semibold text-slate-900">{summary.headline}</h2>
      <p className="mt-2 text-sm text-slate-600">
        {testName} · 结果码 {shareCode} · {summary.modeLabel}
      </p>
      <div className="mt-4 space-y-2 text-sm text-slate-700">
        {summary.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-600">关系提醒：{summary.relation}</p>
    </div>
  );
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { a, b } = await searchParams;

  if (!a || !b) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-slate-900">结果对比</h1>
        <p className="text-sm text-slate-600">请从结果页输入两个结果码后，再打开对比页。</p>
        <Link href="/" className="inline-block apple-btn">
          返回首页
        </Link>
      </section>
    );
  }

  const [left, right] = await Promise.all([getResultByCode(a), getResultByCode(b)]);
  const config = await getConfigOrFail();

  if (!left || !right) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-slate-900">结果不存在</h1>
        <p className="text-sm text-slate-600">任一结果码无效，请检查后重试。</p>
        <Link href="/" className="inline-block apple-btn">
          返回首页
        </Link>
      </section>
    );
  }

  const [leftHydrated, rightHydrated] = [hydrateStoredResult(config, left), hydrateStoredResult(config, right)];
  const leftTest = config.tests.find((item) => item.slug === left.testSlug);
  const rightTest = config.tests.find((item) => item.slug === right.testSlug);

  if (!leftHydrated || !rightHydrated || !leftTest || !rightTest) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-slate-900">对比数据异常</h1>
        <p className="text-sm text-slate-600">当前配置与结果数据不一致，请稍后重试。</p>
        <Link href="/" className="inline-block apple-btn">
          返回首页
        </Link>
      </section>
    );
  }

  const leftZodiac = getZodiacLabel(left.response.zodiac);
  const rightZodiac = getZodiacLabel(right.response.zodiac);
  const leftSummary = buildCompareSummary(leftTest.name, left.shareCode, left.response.mbtiCode, leftZodiac, leftHydrated);
  const rightSummary = buildCompareSummary(rightTest.name, right.shareCode, right.response.mbtiCode, rightZodiac, rightHydrated);

  const sameMbti = left.response.mbtiCode === right.response.mbtiCode;
  const sameZodiac = left.response.zodiac === right.response.zodiac;

  return (
    <section className="space-y-6">
      <div className="apple-card">
        <h1 className="text-3xl font-bold text-slate-900">结果对比</h1>
        <p className="mt-2 text-sm text-slate-600">
          MBTI：{sameMbti ? "相同" : "不同"} · 太阳星座：{sameZodiac ? "相同" : "不同"}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ResultCard title="我的结果" testName={leftTest.name} shareCode={left.shareCode} summary={leftSummary} />
        <ResultCard title="对方结果" testName={rightTest.name} shareCode={right.shareCode} summary={rightSummary} />
      </div>

      <div className="apple-card">
        <h2 className="text-xl font-semibold text-slate-900">对比观察</h2>
        <div className="mt-3 space-y-2 text-sm text-slate-700">
          <p>工作环境：左侧更偏向 “{leftSummary.lines[leftSummary.lines.length - 1]}”，右侧更偏向 “{rightSummary.lines[rightSummary.lines.length - 1]}”。</p>
          <p>关系提醒：左侧是 “{leftSummary.relation}”，右侧是 “{rightSummary.relation}”。</p>
          <p>如果两人 MBTI 或太阳星座相同，也不要直接等同为完全相似，重点还是看下面各体系给出的差异描述。</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/result/${left.shareCode}`} className="apple-btn">
          查看我的结果
        </Link>
        <Link href={`/result/${right.shareCode}`} className="apple-btn">
          查看对方结果
        </Link>
        <Link href="/" className="apple-btn-primary">
          返回首页
        </Link>
      </div>
    </section>
  );
}
