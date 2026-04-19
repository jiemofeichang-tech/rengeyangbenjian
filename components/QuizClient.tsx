"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { MbtiReportCard } from "@/components/MbtiReportCard";
import { buildMbtiAnalysis } from "@/lib/engine";
import { getMbtiAxisInsight, getMbtiAxisLabel, getMbtiStrengthLabel, getQuestionSectionLabel } from "@/lib/labels";
import { buildMbtiDocReport, getMbtiDocQuestionCount, isMbtiDocQuestion, isMbtiDocTestSlug, isMbtiDocWarningId } from "@/lib/mbti-doc";
import type {
  AnswerMap,
  AstroSnapshot,
  BaziSnapshot,
  BirthPlace,
  DateQuestion,
  EvalConfig,
  LikertQuestion,
  LocationQuestion,
  MbtiReport,
  MbtiProfile,
  McqQuestion,
  Question,
  TarotSpread,
  TestMeta,
  TimeQuestion,
  ZodiacSnapshot
} from "@/lib/schema";

const REMINDER_REF = "next-quiz-reminder";
const PERSONALIZATION_OPT_OUT_KEY = "personalization-opt-out";

type DateDraft = {
  year: string;
  month: string;
  day: string;
};

type PreviewConfig = Pick<
  EvalConfig,
  "mbtiProfiles" | "zodiacProfiles" | "tarotProfiles" | "baziProfiles" | "astroProfiles"
>;

type BirthPreviewResponse = {
  birthTimeUsed: string;
  birthTimeEstimated: boolean;
  zodiacSnapshot: ZodiacSnapshot;
  baziSnapshot: BaziSnapshot;
  astroSnapshot: AstroSnapshot;
};

type BirthDrivenScreen =
  | "intro"
  | "mbti"
  | "mbti-result"
  | "birth"
  | "zodiac"
  | "bazi"
  | "astro"
  | "tarot-draw"
  | "tarot-result";

type LegacyDraft = {
  sessionId?: string | null;
  answers?: AnswerMap;
  index?: number;
  dateDrafts?: Record<string, DateDraft>;
  dismissedWarningIds?: string[];
};

type BirthDrivenDraft = {
  started?: boolean;
  screen?: BirthDrivenScreen;
  mbtiIndex?: number;
  answers?: AnswerMap;
  dateDraft?: DateDraft;
  birthPlace?: BirthPlace | null;
  birthPlaceQuery?: string;
  birthPreview?: BirthPreviewResponse | null;
  tarotSpread?: TarotSpread | null;
  sessionId?: string | null;
  dismissedWarningIds?: string[];
};

const likertChoices = [
  { id: "1", label: "非常不同意" },
  { id: "2", label: "不同意" },
  { id: "3", label: "有点不同意" },
  { id: "4", label: "中立" },
  { id: "5", label: "有点同意" },
  { id: "6", label: "同意" },
  { id: "7", label: "非常同意" }
];

const birthDrivenStageMeta: Record<
  Exclude<BirthDrivenScreen, "intro">,
  { stage: number; total: number; label: string; detail: string; minutes: number }
> = {
  mbti: { stage: 1, total: 6, label: "MBTI风格阶段", detail: "28 道单选情境题，会穿插缓冲题和重题过渡卡。", minutes: 5 },
  "mbti-result": { stage: 1, total: 6, label: "MBTI阶段结果", detail: "先看四维解读和 3 个关键选择，再进入出生信息阶段。", minutes: 5 },
  birth: { stage: 2, total: 6, label: "出生信息", detail: "用出生信息直算星座、八字和星盘。", minutes: 3 },
  zodiac: { stage: 3, total: 6, label: "太阳星座", detail: "先看太阳星座的气质主线。", minutes: 2 },
  bazi: { stage: 4, total: 6, label: "生辰八字", detail: "再看四柱、日主和五行偏向。", minutes: 2 },
  astro: { stage: 5, total: 6, label: "星盘与宫位", detail: "接着看太阳、月亮、上升和宫位重心。", minutes: 1 },
  "tarot-draw": { stage: 6, total: 6, label: "塔罗抽牌", detail: "最后抽三张牌，看现状、阻力和建议。", minutes: 1 },
  "tarot-result": { stage: 6, total: 6, label: "塔罗结果", detail: "塔罗解锁后就可以生成完整结果页。", minutes: 1 }
};

function answerStorageKey(slug: string) {
  return `quiz-draft-${slug}`;
}

function isDateQuestion(question: Question): question is DateQuestion {
  return question.type === "date";
}

function isTimeQuestion(question: Question): question is TimeQuestion {
  return question.type === "time";
}

function isMcqQuestion(question: Question): question is McqQuestion {
  return question.type === "mcq";
}

function isLikertQuestion(question: Question): question is LikertQuestion {
  return question.type === "likert";
}

function isLocationQuestion(question: Question): question is LocationQuestion {
  return question.type === "location";
}

function getVisitContext() {
  if (typeof window === "undefined") {
    return { source: "home", referrer: "/" };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    source: params.get("source") || "home",
    referrer: params.get("referrer") || window.location.pathname
  };
}

function emptyDateDraft(): DateDraft {
  return { year: "", month: "", day: "" };
}

function parseDateDraft(value?: string): DateDraft {
  if (!value) {
    return emptyDateDraft();
  }

  const [year = "", month = "", day = ""] = value.split("-");
  return { year, month, day };
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function normalizeDateDraft(draft: DateDraft): DateDraft {
  const year = draft.year.slice(0, 4);
  const month = draft.month.slice(0, 2);
  let day = draft.day.slice(0, 2);

  if (!year || !month) {
    return { year, month, day };
  }

  const yearNumber = Number(year);
  const monthNumber = Number(month);
  if (!Number.isFinite(yearNumber) || !Number.isFinite(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    return { year, month, day };
  }

  const maxDay = getDaysInMonth(yearNumber, monthNumber);
  if (day && Number(day) > maxDay) {
    day = "";
  }

  return { year, month, day };
}

function draftToDateValue(draft: DateDraft) {
  const normalized = normalizeDateDraft(draft);
  if (!normalized.year || !normalized.month || !normalized.day) {
    return "";
  }

  return `${normalized.year}-${normalized.month.padStart(2, "0")}-${normalized.day.padStart(2, "0")}`;
}

function buildStages(questions: Question[]) {
  return questions.reduce<Array<{ section: string; label: string; count: number }>>((acc, question) => {
    const previous = acc[acc.length - 1];
    if (previous && previous.section === question.section) {
      previous.count += 1;
      return acc;
    }

    acc.push({
      section: question.section,
      label: getQuestionSectionLabel(question.section),
      count: 1
    });
    return acc;
  }, []);
}

function getDaysOptions(draft: DateDraft) {
  const days = draft.year && draft.month ? getDaysInMonth(Number(draft.year), Number(draft.month)) : 31;
  return Array.from({ length: days }, (_, index) => `${index + 1}`.padStart(2, "0"));
}

function formatBirthPlace(place: BirthPlace) {
  return [place.country, place.admin1, place.admin2, place.admin3, place.admin4, place.name]
    .filter((item, index, array) => Boolean(item) && array.indexOf(item) === index)
    .join(" / ");
}

function formatBirthPlaceMeta(place: BirthPlace) {
  const coordinateText = `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`;
  const populationText = typeof place.population === "number" ? `人口约 ${place.population.toLocaleString("zh-CN")}` : "";
  return [place.timezone, coordinateText, populationText].filter(Boolean).join(" / ");
}

function isMobileViewport() {
  return typeof window !== "undefined" && window.innerWidth < 768;
}

function scrollFieldIntoView(element: HTMLElement | null, block: ScrollLogicalPosition = "center") {
  if (!element || !isMobileViewport()) {
    return;
  }

  window.setTimeout(() => {
    element.scrollIntoView({ behavior: "smooth", block });
  }, 80);
}

function StageProgress({
  title,
  detail,
  stage,
  total,
  progress,
  subLabel
}: {
  title: string;
  detail: string;
  stage: number;
  total: number;
  progress: number;
  subLabel?: string;
}) {
  return (
    <div className="apple-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            阶段 {stage}/{total}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-2 text-sm text-slate-600">{detail}</p>
          {subLabel ? <p className="mt-2 text-sm text-slate-500">{subLabel}</p> : null}
        </div>
        <div className="apple-chip">分段完成更容易坚持</div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-[var(--apple-accent)] transition-all" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function PrecisionNotice({ visible }: { visible: boolean }) {
  if (!visible) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      未提供准确出生时间，八字与星盘精度已降低。本次默认按中午 12:00 估算，仅供娱乐参考。
    </div>
  );
}

function LikertScale({
  question,
  value,
  onSelect
}: {
  question: LikertQuestion;
  value?: string;
  onSelect: (answerId: string) => void;
}) {
  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
        <span>{question.leftLabel}</span>
        <span>{question.neutralLabel ?? "中立"}</span>
        <span>{question.rightLabel}</span>
      </div>
      <div className="space-y-2">
        {likertChoices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            onClick={() => onSelect(choice.id)}
            aria-pressed={value === choice.id}
            className={`apple-option w-full text-left ${value === choice.id ? "is-selected" : ""}`}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="text-base font-medium text-slate-900">{choice.label}</span>
              {choice.id === "4" ? <span className="apple-chip">中立位</span> : null}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function MbtiStageSummary({
  code,
  profile,
  axisScores,
  stability
}: {
  code: string;
  profile?: MbtiProfile;
  axisScores: ReturnType<typeof buildMbtiAnalysis>["axisScores"];
  stability: number;
}) {
  return (
    <div className="apple-card">
      <p className="text-sm text-slate-500">阶段性结果</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">你的 MBTI 倾向是 {code}</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        {profile ? `${profile.title}：${profile.summary}` : "这一步先给出四轴倾向和当前偏好强度。"}
      </p>
      <div className="mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-900">四轴连续分数</p>
          <span className="rounded-full bg-white px-3 py-1 text-xs text-slate-600">稳定度 {stability}/100</span>
        </div>
        <div className="mt-4 space-y-4">
          {Object.values(axisScores).map((axisScore) => (
            <div key={axisScore.axis} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium text-slate-900">
                  {getMbtiAxisLabel(axisScore.axis)} · {axisScore.typeLetter}
                </span>
                <span className="text-slate-500">{getMbtiStrengthLabel(axisScore.strength)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[var(--apple-accent)] transition-all"
                  style={{ width: `${Math.max(axisScore.percentLeft, axisScore.percentRight)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {axisScore.leftLetter} {axisScore.percentLeft}%
                </span>
                <span>
                  {axisScore.rightLetter} {axisScore.percentRight}%
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">{getMbtiAxisInsight(axisScore)}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        这是阶段性倾向，不代表能力高低，也不是官方临床或认证结论。
      </p>
    </div>
  );
}

function SharedIntro({
  test,
  disclaimer,
  hasBirthInputs,
  contractLines,
  stages,
  ageConfirmed,
  birthConsent,
  personalizationOptOut,
  onAgeChange,
  onBirthConsentChange,
  onPersonalizationChange,
  onStart,
  startLabel,
  error
}: {
  test: TestMeta;
  disclaimer: string;
  hasBirthInputs: boolean;
  contractLines?: string[];
  stages: Array<{ label: string; detail: string; count?: number }>;
  ageConfirmed: boolean;
  birthConsent: boolean;
  personalizationOptOut: boolean;
  onAgeChange: (checked: boolean) => void;
  onBirthConsentChange: (checked: boolean) => void;
  onPersonalizationChange: (checked: boolean) => void;
  onStart: () => void;
  startLabel: string;
  error: string;
}) {
  return (
    <section className="quiz-screen">
      <div className="apple-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">开始前先看一眼</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">{test.name}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{test.description}</p>
          </div>
          <Link href="/" className="apple-btn-ghost">
            返回首页
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="apple-card">
          <h2 className="text-lg font-semibold text-slate-900">测试安排</h2>
          <p className="mt-3 text-sm text-slate-700">预计用时：约 {test.estimateMinutes} 分钟</p>
          <p className="mt-2 text-sm text-slate-700">每一段做完都会先给阶段性结果，不需要一口气熬到最后。</p>
          <div className="mt-4 space-y-3">
            {stages.map((stage, index) => (
              <div key={`${stage.label}-${index}`} className="rounded-2xl border border-slate-200 px-4 py-3">
                <p className="text-sm font-medium text-slate-900">
                  第 {index + 1} 段 · {stage.label}
                </p>
                <p className="mt-1 text-sm text-slate-600">{stage.detail}</p>
                {typeof stage.count === "number" ? (
                  <p className="mt-1 text-xs text-slate-500">{stage.count} 个问题或动作</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="apple-card">
          <h2 className="text-lg font-semibold text-slate-900">开始前准备</h2>
          <ul className="mt-3 space-y-3 text-sm text-slate-700">
            <li>按直觉作答就够了，不需要找“标准答案”。</li>
            <li>{hasBirthInputs ? "建议准备出生年月日、出生时间和出生地。" : "这套测试不需要额外准备信息。"}</li>
            <li>中途中断时，这台设备会保留本地草稿，方便稍后继续。</li>
            <li>结果默认分体系展示，不会把所有体系硬压成一个唯一结论。</li>
          </ul>

          <div className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(event) => onAgeChange(event.target.checked)}
                className="mt-0.5"
              />
              <span>我已年满 16 周岁；若未满，请在监护人了解后再继续。</span>
            </label>
            {hasBirthInputs ? (
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={birthConsent}
                  onChange={(event) => onBirthConsentChange(event.target.checked)}
                  className="mt-0.5"
                />
                <span>我知晓出生信息只用于本次娱乐测算和本地草稿恢复，不写入分享结果。</span>
              </label>
            ) : null}
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={personalizationOptOut}
                onChange={(event) => onPersonalizationChange(event.target.checked)}
                className="mt-0.5"
              />
              <span>关闭个性化复测提醒和本地推荐提示。</span>
            </label>
          </div>

          <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-medium text-slate-900">隐私说明</p>
            <p className="mt-2 leading-relaxed">
              出生年月日时和出生地只用于本次娱乐测算与本地草稿恢复，分享结果不会暴露这些原始信息。
              <Link href="/about" className="ml-1 text-[var(--apple-accent)] hover:underline">
                查看正式说明
              </Link>
            </p>
          </div>
        </div>
      </div>

      {contractLines && contractLines.length > 0 ? (
        <div className="apple-card">
          <p className="text-sm text-slate-500">开场心理合同</p>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
            {contractLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          onClick={onStart}
          className="apple-btn-primary"
          disabled={!ageConfirmed || (hasBirthInputs && !birthConsent)}
        >
          {startLabel}
        </button>
        <Link href="/about" className="apple-btn">
          关于我们
        </Link>
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      <div className="rounded-xl bg-slate-100 p-4 text-xs text-slate-600">{disclaimer}</div>
    </section>
  );
}

function BirthDrivenQuizClient({
  test,
  questions,
  disclaimer,
  previewConfig
}: {
  test: TestMeta;
  questions: Question[];
  disclaimer: string;
  previewConfig: PreviewConfig;
}) {
  const router = useRouter();
  const visitContext = useMemo(() => getVisitContext(), []);
  const mbtiQuestions = useMemo(
    () => questions.filter((question): question is McqQuestion => isMbtiDocQuestion(question)),
    [questions]
  );
  const birthDateQuestion = useMemo(
    () => questions.find((question): question is DateQuestion => isDateQuestion(question)),
    [questions]
  );
  const birthTimeQuestion = useMemo(
    () => questions.find((question): question is TimeQuestion => isTimeQuestion(question)),
    [questions]
  );
  const birthPlaceQuestion = useMemo(
    () => questions.find((question): question is LocationQuestion => isLocationQuestion(question)),
    [questions]
  );
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: currentYear - 1900 + 1 }, (_, index) => `${currentYear - index}`);

  const [started, setStarted] = useState(false);
  const [screen, setScreen] = useState<BirthDrivenScreen>("intro");
  const [mbtiIndex, setMbtiIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [dateDraft, setDateDraft] = useState<DateDraft>(emptyDateDraft());
  const [birthPlace, setBirthPlace] = useState<BirthPlace | null>(null);
  const [birthPlaceQuery, setBirthPlaceQuery] = useState("");
  const [birthPlaceResults, setBirthPlaceResults] = useState<BirthPlace[]>([]);
  const [birthPreview, setBirthPreview] = useState<BirthPreviewResponse | null>(null);
  const [tarotSpread, setTarotSpread] = useState<TarotSpread | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [dismissedWarningIds, setDismissedWarningIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [birthConsent, setBirthConsent] = useState(false);
  const [personalizationOptOut, setPersonalizationOptOut] = useState(false);
  const [drawingTarot, setDrawingTarot] = useState(false);
  const [revealedTarotCount, setRevealedTarotCount] = useState(0);
  const [isPending, startTransition] = useTransition();
  const deferredBirthPlaceQuery = useDeferredValue(birthPlaceQuery);
  const tarotCardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const mbtiEvalConfig = useMemo(
    () =>
      ({
        version: 1,
        tests: [],
        questions: mbtiQuestions,
        mbtiProfiles: previewConfig.mbtiProfiles,
        zodiacProfiles: previewConfig.zodiacProfiles,
        comboRules: { A: [], B: [] },
        disclaimer: "",
        abAllocation: {}
      }) as EvalConfig,
    [mbtiQuestions, previewConfig.mbtiProfiles, previewConfig.zodiacProfiles]
  );

  const mbtiAnalysis = useMemo(() => buildMbtiAnalysis(mbtiEvalConfig, answers), [answers, mbtiEvalConfig]);
  const mbtiCode = mbtiAnalysis.code;
  const mbtiReport = useMemo(() => buildMbtiDocReport(mbtiEvalConfig, answers, mbtiAnalysis), [answers, mbtiAnalysis, mbtiEvalConfig]);
  const mbtiProfile = previewConfig.mbtiProfiles[mbtiCode] as MbtiProfile | undefined;
  const currentMbtiQuestion = mbtiQuestions[mbtiIndex];
  const warningActive =
    currentMbtiQuestion &&
    isMbtiDocWarningId(currentMbtiQuestion.id) &&
    !dismissedWarningIds.includes(currentMbtiQuestion.id);
  const birthDateValue = draftToDateValue(dateDraft);
  const dayOptions = getDaysOptions(dateDraft);
  const answeredMbtiCount = mbtiQuestions.filter((question) => Boolean(answers[question.id])).length;
  const birthTimeEstimated = birthPreview?.birthTimeEstimated ?? !Boolean(answers[birthTimeQuestion?.id ?? ""]);

  useEffect(() => {
    const raw = localStorage.getItem(answerStorageKey(test.slug));
    const personalizationRaw = localStorage.getItem(PERSONALIZATION_OPT_OUT_KEY);

    if (personalizationRaw === "1") {
      setPersonalizationOptOut(true);
    }

    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as BirthDrivenDraft;
      setStarted(Boolean(parsed.started));
      setScreen(parsed.screen ?? "intro");
      setMbtiIndex(Math.max(0, Math.min(parsed.mbtiIndex ?? 0, Math.max(0, mbtiQuestions.length - 1))));
      setAnswers(parsed.answers ?? {});
      setDateDraft(parsed.dateDraft ?? emptyDateDraft());
      setBirthPlace(parsed.birthPlace ?? null);
      setBirthPlaceQuery(parsed.birthPlaceQuery ?? "");
      setBirthPreview(parsed.birthPreview ?? null);
      setTarotSpread(parsed.tarotSpread ?? null);
      setSessionId(parsed.sessionId ?? null);
      setDismissedWarningIds(parsed.dismissedWarningIds ?? []);

      if (parsed.started) {
        setAgeConfirmed(true);
        setBirthConsent(true);
      }
    } catch {
      localStorage.removeItem(answerStorageKey(test.slug));
    }
  }, [mbtiQuestions.length, test.slug]);

  useEffect(() => {
    const draft: BirthDrivenDraft = {
      started,
      screen,
      mbtiIndex,
      answers,
      dateDraft,
      birthPlace,
      birthPlaceQuery,
      birthPreview,
      tarotSpread,
      sessionId,
      dismissedWarningIds
    };
    localStorage.setItem(answerStorageKey(test.slug), JSON.stringify(draft));
  }, [answers, birthPlace, birthPlaceQuery, birthPreview, dateDraft, dismissedWarningIds, mbtiIndex, screen, sessionId, started, tarotSpread, test.slug]);

  useEffect(() => {
    if (personalizationOptOut) {
      localStorage.setItem(PERSONALIZATION_OPT_OUT_KEY, "1");
      localStorage.removeItem(REMINDER_REF);
      return;
    }

    localStorage.removeItem(PERSONALIZATION_OPT_OUT_KEY);
  }, [personalizationOptOut]);

  useEffect(() => {
    if (!started || sessionId) {
      return;
    }

    const run = async () => {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testSlug: test.slug, ...visitContext })
      });
      const data = await response.json();
      if (response.ok) {
        setSessionId(data.sessionId);
      }
    };

    void run();
  }, [sessionId, started, test.slug, visitContext]);

  useEffect(() => {
    if (!started || !sessionId) {
      return;
    }

    const answeredCount = answeredMbtiCount + (birthDateValue ? 1 : 0) + (birthPlace ? 1 : 0) + (tarotSpread ? 1 : 0);
    const timer = setTimeout(async () => {
      await fetch("/api/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          answeredCount,
          currentIndex: answeredCount,
          lastQuestionSection: screen === "mbti" ? "mbti" : "birth"
        })
      }).catch(() => {});
    }, 250);

    return () => clearTimeout(timer);
  }, [answeredMbtiCount, birthDateValue, birthPlace, screen, sessionId, started, tarotSpread]);

  useEffect(() => {
    if (screen !== "birth") {
      return;
    }

    const query = deferredBirthPlaceQuery.trim();
    if (query.length < 2) {
      setBirthPlaceResults([]);
      setSearchError("");
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    setSearchError("");

    const run = async () => {
      try {
        const response = await fetch(`/api/location/search?q=${encodeURIComponent(query)}`);
        const data = (await response.json()) as { results?: BirthPlace[]; error?: string };
        if (cancelled) {
          return;
        }
        if (!response.ok) {
          throw new Error(data.error || "出生地搜索失败");
        }
        setBirthPlaceResults(Array.isArray(data.results) ? data.results : []);
      } catch (searchFailure) {
        if (!cancelled) {
          setBirthPlaceResults([]);
          setSearchError(searchFailure instanceof Error ? searchFailure.message : "出生地搜索失败");
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [deferredBirthPlaceQuery, screen]);

  useEffect(() => {
    if (screen !== "tarot-draw" || !tarotSpread) {
      setRevealedTarotCount(0);
      return;
    }

    const timers = tarotSpread.cards.map((_, index) =>
      window.setTimeout(() => {
        setRevealedTarotCount(index + 1);
        scrollFieldIntoView(tarotCardRefs.current[index], "center");
      }, 120 + index * 420)
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [screen, tarotSpread]);

  const startQuiz = () => {
    if (!ageConfirmed) {
      setError("开始前请先确认年龄提示。");
      return;
    }

    if (!birthConsent) {
      setError("开始前请先确认出生信息使用说明。");
      return;
    }

    setStarted(true);
    setScreen("mbti");
    setError("");
  };

  const pickDatePart = (field: keyof DateDraft, value: string) => {
    const nextDraft = normalizeDateDraft({ ...dateDraft, [field]: value });
    const nextValue = draftToDateValue(nextDraft);

    setDateDraft(nextDraft);
    if (birthDateQuestion) {
      setAnswers((previous) => {
        const next = { ...previous };
        if (nextValue) {
          next[birthDateQuestion.id] = nextValue;
        } else {
          delete next[birthDateQuestion.id];
        }
        return next;
      });
    }
    setBirthPreview(null);
    setError("");
  };

  const updateBirthTime = (value: string) => {
    if (!birthTimeQuestion) {
      return;
    }

    setAnswers((previous) => {
      const next = { ...previous };
      if (value) {
        next[birthTimeQuestion.id] = value;
      } else {
        delete next[birthTimeQuestion.id];
      }
      return next;
    });
    setBirthPreview(null);
    setError("");
  };

  const pickMbtiAnswer = (questionId: string, optionId: string) => {
    setAnswers((previous) => ({ ...previous, [questionId]: optionId }));
    setError("");

    if (mbtiIndex >= mbtiQuestions.length - 1) {
      setScreen("mbti-result");
      return;
    }

    setMbtiIndex((previous) => previous + 1);
  };

  const skipCurrentMbtiQuestion = () => {
    setError("");
    if (mbtiIndex >= mbtiQuestions.length - 1) {
      setScreen("mbti-result");
      return;
    }
    setMbtiIndex((previous) => previous + 1);
  };

  const selectBirthPlace = (place: BirthPlace) => {
    setBirthPlace(place);
    setBirthPlaceQuery(formatBirthPlace(place));
    if (birthPlaceQuestion) {
      setAnswers((previous) => ({ ...previous, [birthPlaceQuestion.id]: place.id }));
    }
    setBirthPlaceResults([]);
    setSearchError("");
    setBirthPreview(null);
    setError("");
  };

  const goBirthPreview = () => {
    if (!birthDateValue) {
      setError("请先选择出生日期。");
      return;
    }
    if (!birthPlace) {
      setError("请先搜索并选择出生地。");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/birth-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            birthDate: birthDateValue,
            birthTime: birthTimeQuestion ? answers[birthTimeQuestion.id] || undefined : undefined,
            birthPlace
          })
        });
        const data = (await response.json()) as BirthPreviewResponse & { error?: string };
        if (!response.ok) {
          throw new Error(data.error || "出生信息解析失败");
        }

        setBirthPreview(data);
        setScreen("zodiac");
        setError("");
      } catch (previewFailure) {
        setError(previewFailure instanceof Error ? previewFailure.message : "出生信息解析失败");
      }
    });
  };

  const ensureTarotSpread = async () => {
    if (!sessionId) {
      throw new Error("会话还没准备好，请稍后再试。");
    }

    const response = await fetch("/api/tarot/draw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId })
    });
    const data = (await response.json()) as { tarotSpread?: TarotSpread; error?: string };
    if (!response.ok || !data.tarotSpread) {
      throw new Error(data.error || "塔罗抽牌失败");
    }
    setTarotSpread(data.tarotSpread);
    return data.tarotSpread;
  };

  const drawTarot = async () => {
    setDrawingTarot(true);
    setError("");
    try {
      await ensureTarotSpread();
    } catch (tarotFailure) {
      setError(tarotFailure instanceof Error ? tarotFailure.message : "塔罗抽牌失败");
    } finally {
      setDrawingTarot(false);
    }
  };

  const submitFinal = () => {
    if (!birthDateValue || !birthPlace || !tarotSpread) {
      setError("出生信息或塔罗牌阵缺失，请返回补全后再提交。");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            testSlug: test.slug,
            sessionId,
            answers,
            birthDate: birthDateValue,
            birthTime: birthTimeQuestion ? answers[birthTimeQuestion.id] || undefined : undefined,
            birthPlace,
            tarotSpread,
            ...visitContext
          })
        });
        const data = (await response.json()) as { shareCode?: string; error?: string };
        if (!response.ok || !data.shareCode) {
          throw new Error(data.error || "提交失败");
        }

        localStorage.removeItem(answerStorageKey(test.slug));
        router.replace(`/result/${data.shareCode}`);
      } catch (submitFailure) {
        setError(submitFailure instanceof Error ? submitFailure.message : "提交失败");
      }
    });
  };

  const onRestart = () => {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm("确定重新开始吗？当前进度会被清空。");
      if (!confirmed) {
        return;
      }
    }

    setStarted(false);
    setScreen("intro");
    setMbtiIndex(0);
    setAnswers({});
    setDateDraft(emptyDateDraft());
    setBirthPlace(null);
    setBirthPlaceQuery("");
    setBirthPlaceResults([]);
    setBirthPreview(null);
    setTarotSpread(null);
    setRevealedTarotCount(0);
    setSessionId(null);
    setDismissedWarningIds([]);
    setAgeConfirmed(false);
    setBirthConsent(false);
    setError("");
    localStorage.removeItem(answerStorageKey(test.slug));
    localStorage.removeItem(REMINDER_REF);
  };

  const goHome = () => {
    if (typeof window !== "undefined" && (answeredMbtiCount > 0 || birthDateValue || Boolean(tarotSpread))) {
      const confirmed = window.confirm("当前草稿会保留在这台设备上，确定先返回首页吗？");
      if (!confirmed) {
        return;
      }
    }
    router.push("/");
  };

  if (!birthDateQuestion || !birthTimeQuestion || !birthPlaceQuestion) {
    return (
      <div className="apple-card">
        <p className="text-sm text-slate-600">五份样本测试配置不完整，缺少出生信息字段。</p>
        <div className="mt-4">
          <Link href="/" className="apple-btn">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  if (!started || screen === "intro") {
    return (
      <SharedIntro
        test={test}
        disclaimer={disclaimer}
        hasBirthInputs
        contractLines={isMbtiDocTestSlug(test.slug) ? [
          "这套题里有一些会让你难受的情境。",
          "我们不是在审判你，也不在猜你是好人还是坏人。",
          "我们只是想看看，在没有正确答案的地方，你会往哪个方向走。",
          "越诚实，结果越准，这不是套话，是这类测试唯一能准的前提。",
          "你可以随时跳过任何一题，也可以随时关掉。"
        ] : undefined}
        stages={[
          { label: "MBTI风格测试", detail: "先完成 28 道单选情境题，先拿到完整 MBTI 阶段结果。", count: mbtiQuestions.length },
          { label: "出生信息", detail: "再输入出生日期、出生时间和出生地，直算星座、八字和星盘。", count: 3 },
          { label: "塔罗", detail: "最后抽三张牌，看现状、阻力和建议。", count: 3 }
        ]}
        ageConfirmed={ageConfirmed}
        birthConsent={birthConsent}
        personalizationOptOut={personalizationOptOut}
        onAgeChange={setAgeConfirmed}
        onBirthConsentChange={setBirthConsent}
        onPersonalizationChange={setPersonalizationOptOut}
        onStart={startQuiz}
        startLabel={answeredMbtiCount > 0 || birthDateValue || Boolean(tarotSpread) ? "继续测试" : "我准备好了"}
        error={error}
      />
    );
  }

  if (screen === "mbti" && currentMbtiQuestion) {
    const stage = birthDrivenStageMeta.mbti;
    return (
      <section className="quiz-screen">
        <StageProgress
          title={stage.label}
          detail={stage.detail}
          stage={stage.stage}
          total={stage.total}
          progress={((mbtiIndex + 1) / Math.max(1, mbtiQuestions.length)) * 100}
          subLabel={`MBTI ${mbtiIndex + 1}/${mbtiQuestions.length} · 还需约 ${Math.max(
            1,
            Math.ceil((mbtiQuestions.length - (mbtiIndex + 1)) / 6)
          )} 分钟`}
        />

        {warningActive ? (
          <div className="apple-card quiz-question-card">
            <p className="text-sm text-slate-500">重题过渡卡</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">深呼吸，下一题可能让你不舒服。</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">这很正常。按直觉选，不需要把自己包装得特别体面。</p>
            <button
              onClick={() =>
                setDismissedWarningIds((previous) =>
                  previous.includes(currentMbtiQuestion.id) ? previous : [...previous, currentMbtiQuestion.id]
                )
              }
              className="apple-btn-primary mt-5"
            >
              继续这题
            </button>
          </div>
        ) : (
          <div className="apple-card quiz-question-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-slate-500">MBTI · 第 {mbtiIndex + 1} 题</div>
              <button onClick={goHome} className="apple-btn-ghost">
                返回首页
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-500">{currentMbtiQuestion.tag}</p>
            <h2 className="mt-2 text-[20px] font-medium leading-[1.55] text-slate-900 md:text-[22px]">
              {currentMbtiQuestion.stem ?? currentMbtiQuestion.text}
            </h2>
            <div className="mt-6 space-y-2 md:space-y-3">
              {currentMbtiQuestion.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => pickMbtiAnswer(currentMbtiQuestion.id, option.id)}
                  aria-pressed={answers[currentMbtiQuestion.id] === option.id}
                  className={`apple-option w-full text-left ${answers[currentMbtiQuestion.id] === option.id ? "is-selected" : ""}`}
                >
                  <span className="block text-sm text-slate-500">{option.letter ?? option.id}</span>
                  <span className="mt-1 block text-base font-medium text-slate-900">{option.text ?? option.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setMbtiIndex((previous) => Math.max(0, previous - 1))} className="apple-btn" disabled={mbtiIndex === 0}>
            上一题
          </button>
          {!warningActive ? (
            <button onClick={skipCurrentMbtiQuestion} className="apple-btn">
              跳过本题
            </button>
          ) : null}
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
      </section>
    );
  }

  if (screen === "mbti-result") {
    const stage = birthDrivenStageMeta["mbti-result"];
    return (
      <section className="quiz-screen">
        <StageProgress
          title={stage.label}
          detail={stage.detail}
          stage={stage.stage}
          total={stage.total}
          progress={(stage.stage / stage.total) * 100}
          subLabel={`MBTI 已完成 ${mbtiQuestions.length}/${mbtiQuestions.length}`}
        />

        <MbtiReportCard report={mbtiReport} axisScores={mbtiAnalysis.axisScores} disclaimer={disclaimer} />

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("birth")} className="apple-btn-primary">
            继续下一段
          </button>
          <button onClick={() => setScreen("mbti")} className="apple-btn">
            返回上一题
          </button>
        </div>
      </section>
    );
  }

  if (screen === "birth") {
    const stage = birthDrivenStageMeta.birth;
    return (
      <section className="quiz-screen">
        <StageProgress
          title={stage.label}
          detail={stage.detail}
          stage={stage.stage}
          total={stage.total}
          progress={(stage.stage / stage.total) * 100}
          subLabel={`填写出生信息 · 还需约 ${stage.minutes} 分钟`}
        />

        <PrecisionNotice visible={birthTimeEstimated} />

        <div className="apple-card birth-form-grid">
          <div className="birth-primary-grid">
            <div>
              <label className="block text-sm text-slate-700">出生日期</label>
              <div className="birth-date-grid mt-2">
                <select
                  value={dateDraft.year}
                  onChange={(event) => pickDatePart("year", event.target.value)}
                  onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                  className="apple-input !mt-0"
                >
                <option value="">年份</option>
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year} 年
                  </option>
                ))}
                </select>
                <select
                  value={dateDraft.month}
                  onChange={(event) => pickDatePart("month", event.target.value)}
                  onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                  className="apple-input !mt-0"
                >
                <option value="">月份</option>
                {Array.from({ length: 12 }, (_, index) => `${index + 1}`.padStart(2, "0")).map((month) => (
                  <option key={month} value={month}>
                    {Number(month)} 月
                  </option>
                ))}
                </select>
                <select
                  value={dateDraft.day}
                  onChange={(event) => pickDatePart("day", event.target.value)}
                  onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                  className="apple-input !mt-0"
                >
                <option value="">日期</option>
                {dayOptions.map((day) => (
                  <option key={day} value={day}>
                    {Number(day)} 日
                  </option>
                ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-700">出生时间</label>
              <input
                type="time"
                value={answers[birthTimeQuestion.id] ?? ""}
                onChange={(event) => updateBirthTime(event.target.value)}
                onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                className="apple-input"
              />
              <p className="mt-2 text-xs text-slate-500">如果不清楚，可以留空；系统会按 12:00 估算，并标记精度降低。</p>
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-700">{birthPlaceQuestion.text}</label>
            <input
              value={birthPlaceQuery}
              onChange={(event) => {
                setBirthPlaceQuery(event.target.value);
                setBirthPlace(null);
                setBirthPreview(null);
                if (birthPlaceQuestion) {
                  setAnswers((previous) => {
                    const next = { ...previous };
                    delete next[birthPlaceQuestion.id];
                    return next;
                  });
                }
              }}
              placeholder={birthPlaceQuestion.placeholder ?? "搜索城市并选择"}
              onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
              className="apple-input"
            />
            <p className="mt-2 text-xs text-slate-500">必须从候选城市中选择，不能直接提交自由文本。</p>
            {searchLoading ? <p className="mt-2 text-sm text-slate-500">正在搜索出生地...</p> : null}
            {searchError ? <p className="mt-2 text-sm text-red-500">{searchError}</p> : null}
            {!searchLoading &&
            !birthPlace &&
            deferredBirthPlaceQuery.trim().length >= 2 &&
            birthPlaceResults.length === 0 &&
            !searchError ? (
              <p className="mt-2 text-sm text-slate-500">没有找到匹配城市，请换一个关键词试试。</p>
            ) : null}

            {birthPlaceResults.length > 0 ? (
              <div className="birth-place-results">
                {birthPlaceResults.map((place) => (
                  <button
                    key={`${place.id}-${place.latitude}-${place.longitude}`}
                    type="button"
                    onClick={() => selectBirthPlace(place)}
                    className={`apple-option w-full text-left ${birthPlace?.id === place.id ? "is-selected" : ""}`}
                  >
                    <span className="block text-base font-medium text-slate-900">{formatBirthPlace(place)}</span>
                    <span className="mt-1 block text-sm text-slate-500">{formatBirthPlaceMeta(place)}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {birthPlace ? (
              <p className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">已选择：{formatBirthPlace(birthPlace)}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("mbti-result")} className="apple-btn">
            上一段
          </button>
          <button onClick={goBirthPreview} className="apple-btn-primary" disabled={isPending}>
            {isPending ? "正在计算..." : "查看星座结果"}
          </button>
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
      </section>
    );
  }

  if (!birthPreview) {
    return (
      <div className="apple-card">
        <p className="text-sm text-slate-600">出生信息预览尚未生成，请返回上一段重新计算。</p>
        <div className="mt-4">
          <button onClick={() => setScreen("birth")} className="apple-btn-primary">
            返回出生信息
          </button>
        </div>
      </div>
    );
  }

  if (screen === "zodiac") {
    const stage = birthDrivenStageMeta.zodiac;
    return (
      <section className="quiz-screen">
        <StageProgress title={stage.label} detail={stage.detail} stage={stage.stage} total={stage.total} progress={(stage.stage / stage.total) * 100} />
        <PrecisionNotice visible={birthTimeEstimated} />

        <div className="apple-card">
          <p className="text-sm text-slate-500">太阳星座</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">{birthPreview.zodiacSnapshot.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{birthPreview.zodiacSnapshot.summary}</p>
          <p className="mt-3 text-sm text-slate-700">核心气质：{birthPreview.zodiacSnapshot.coreVibe}</p>
          <p className="mt-2 text-sm text-slate-700">优势：{birthPreview.zodiacSnapshot.strengths.join("、")}</p>
          <p className="mt-2 text-sm text-slate-700">盲点：{birthPreview.zodiacSnapshot.blindSpots.join("、")}</p>
          <p className="mt-2 text-sm text-slate-700">关系风格：{birthPreview.zodiacSnapshot.relationStyle}</p>
          <p className="mt-2 text-sm text-slate-700">工作氛围：{birthPreview.zodiacSnapshot.workStyle}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("birth")} className="apple-btn">
            返回出生信息
          </button>
          <button onClick={() => setScreen("bazi")} className="apple-btn-primary">
            查看八字结果
          </button>
        </div>
      </section>
    );
  }

  if (screen === "bazi") {
    const stage = birthDrivenStageMeta.bazi;
    return (
      <section className="quiz-screen">
        <StageProgress title={stage.label} detail={stage.detail} stage={stage.stage} total={stage.total} progress={(stage.stage / stage.total) * 100} />
        <PrecisionNotice visible={birthTimeEstimated} />

        <div className="apple-card">
          <p className="text-sm text-slate-500">生辰八字</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">{birthPreview.baziSnapshot.dayMasterLabel}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{birthPreview.baziSnapshot.summary}</p>
          <p className="mt-3 text-sm text-slate-700">
            四柱：{birthPreview.baziSnapshot.pillars.year} · {birthPreview.baziSnapshot.pillars.month} · {birthPreview.baziSnapshot.pillars.day} · {birthPreview.baziSnapshot.pillars.hour}
          </p>
          <p className="mt-2 text-sm text-slate-700">
            五行强弱：偏 {birthPreview.baziSnapshot.dominantElement}，较弱的是 {birthPreview.baziSnapshot.weakestElement}
          </p>
          <p className="mt-2 text-sm text-slate-700">优势：{birthPreview.baziSnapshot.strengths.join("、")}</p>
          <p className="mt-2 text-sm text-slate-700">失衡点：{birthPreview.baziSnapshot.blindSpots.join("、")}</p>
          <p className="mt-2 text-sm text-slate-700">关系提醒：{birthPreview.baziSnapshot.relationHint}</p>
          <p className="mt-2 text-sm text-slate-700">工作环境建议：{birthPreview.baziSnapshot.workHint}</p>
          {birthPreview.baziSnapshot.note ? <p className="mt-3 text-xs text-slate-500">{birthPreview.baziSnapshot.note}</p> : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("zodiac")} className="apple-btn">
            返回星座结果
          </button>
          <button onClick={() => setScreen("astro")} className="apple-btn-primary">
            查看星盘结果
          </button>
        </div>
      </section>
    );
  }

  if (screen === "astro") {
    const stage = birthDrivenStageMeta.astro;
    return (
      <section className="quiz-screen">
        <StageProgress title={stage.label} detail={stage.detail} stage={stage.stage} total={stage.total} progress={(stage.stage / stage.total) * 100} />
        <PrecisionNotice visible={birthTimeEstimated} />

        <div className="apple-card">
          <p className="text-sm text-slate-500">星盘主轴</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            太阳 {birthPreview.astroSnapshot.sunSign} · 月亮 {birthPreview.astroSnapshot.moonSign} · 上升 {birthPreview.astroSnapshot.risingSign}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{birthPreview.astroSnapshot.summary}</p>
          <p className="mt-3 text-sm text-slate-700">宫位重心：{birthPreview.astroSnapshot.dominantHouses.join("、")}</p>
          <p className="mt-2 text-sm text-slate-700">人格驱动：{birthPreview.astroSnapshot.coreDrive}</p>
          <p className="mt-2 text-sm text-slate-700">关系模式：{birthPreview.astroSnapshot.relationshipPattern}</p>
          <p className="mt-2 text-sm text-slate-700">职业环境倾向：{birthPreview.astroSnapshot.workStyle}</p>
          <p className="mt-2 text-sm text-slate-700">成长提醒：{birthPreview.astroSnapshot.growthTip}</p>
          <p className="mt-2 text-xs text-slate-500">
            宫制：{birthPreview.astroSnapshot.houseSystem}
            {birthPreview.astroSnapshot.isFallback ? "（已自动降级）" : ""}
          </p>
          {birthPreview.astroSnapshot.note ? <p className="mt-2 text-xs text-slate-500">{birthPreview.astroSnapshot.note}</p> : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("bazi")} className="apple-btn">
            返回八字结果
          </button>
          <button onClick={() => setScreen("tarot-draw")} className="apple-btn-primary">
            去抽塔罗牌
          </button>
        </div>
      </section>
    );
  }

  if (screen === "tarot-draw") {
    const stage = birthDrivenStageMeta["tarot-draw"];
    return (
      <section className="quiz-screen">
        <StageProgress title={stage.label} detail={stage.detail} stage={stage.stage} total={stage.total} progress={(stage.stage / stage.total) * 100} />
        <PrecisionNotice visible={birthTimeEstimated} />

        <div className="apple-card">
          <p className="text-sm text-slate-500">三张牌阵</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">现状 · 阻力 · 建议</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            塔罗这一步不答题，只抽三张大阿尔卡那。同一会话里重复进入，会拿到同一组牌。
          </p>

          {!tarotSpread ? (
            <button onClick={drawTarot} className="apple-btn-primary mt-5" disabled={drawingTarot || !sessionId}>
              {drawingTarot ? "正在洗牌..." : "洗牌并抽三张牌"}
            </button>
          ) : (
            <div className="tarot-stack">
              {tarotSpread.cards.map((card, index) => {
                const revealed = index < revealedTarotCount;
                return (
                  <div
                    key={`${card.position}-${card.key}`}
                    ref={(node) => {
                      tarotCardRefs.current[index] = node;
                    }}
                    className="tarot-card-shell"
                  >
                    {revealed ? (
                      <div className="tarot-card">
                        <p className="text-sm text-slate-500">{card.positionLabel}</p>
                        <h2 className="mt-2 text-lg font-semibold text-slate-900">
                          {card.name} · {card.orientationLabel}
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">{card.headline}</p>
                        <p className="mt-3 text-sm text-slate-700">{card.keywords.join("、")}</p>
                      </div>
                    ) : (
                      <div className="tarot-card-back">
                        <span>等待翻开 {card.positionLabel}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("astro")} className="apple-btn">
            返回星盘结果
          </button>
          <button
            onClick={() => setScreen("tarot-result")}
            className="apple-btn-primary"
            disabled={!tarotSpread || revealedTarotCount < tarotSpread.cards.length}
          >
            查看塔罗解读
          </button>
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
      </section>
    );
  }

  if (screen === "tarot-result" && tarotSpread) {
    const stage = birthDrivenStageMeta["tarot-result"];
    return (
      <section className="quiz-screen">
        <StageProgress title={stage.label} detail={stage.detail} stage={stage.stage} total={stage.total} progress={100} />
        <PrecisionNotice visible={birthTimeEstimated} />

        <div className="tarot-stack">
          {tarotSpread.cards.map((card) => (
            <div key={`${card.position}-${card.key}`} className="apple-card">
              <p className="text-sm text-slate-500">{card.positionLabel}</p>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">
                {card.name} · {card.orientationLabel}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{card.interpretation}</p>
              <p className="mt-3 text-sm text-slate-700">关键词：{card.keywords.join("、")}</p>
            </div>
          ))}
        </div>

        <div className="apple-card">
          <p className="text-sm text-slate-500">塔罗提示</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{tarotSpread.summary}</p>
          <p className="mt-3 text-sm text-slate-700">行动提醒：{tarotSpread.guidance}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setScreen("tarot-draw")} className="apple-btn">
            返回牌阵
          </button>
          <button onClick={submitFinal} className="apple-btn-primary" disabled={isPending}>
            {isPending ? "正在生成结果..." : "生成完整结果"}
          </button>
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
      </section>
    );
  }

  return null;
}

function LegacyQuizClient({
  test,
  questions,
  disclaimer
}: {
  test: TestMeta;
  questions: Question[];
  disclaimer: string;
}) {
  const router = useRouter();
  const visitContext = useMemo(() => getVisitContext(), []);
  const isDocMbtiOnly = test.slug === "quick-mbti";
  const stages = useMemo(() => buildStages(questions), [questions]);
  const hasBirthInputs = useMemo(() => questions.some((question) => question.type === "date" || question.type === "time"), [questions]);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [dateDrafts, setDateDrafts] = useState<Record<string, DateDraft>>({});
  const [index, setIndex] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [dismissedWarningIds, setDismissedWarningIds] = useState<string[]>([]);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [birthConsent, setBirthConsent] = useState(false);
  const [personalizationOptOut, setPersonalizationOptOut] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const current = questions[index];
  const currentDateDraft =
    current && isDateQuestion(current) ? dateDrafts[current.id] ?? parseDateDraft(answers[current.id]) : emptyDateDraft();
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: currentYear - 1900 + 1 }, (_, idx) => `${currentYear - idx}`);
  const dayOptions = getDaysOptions(currentDateDraft);
  const warningActive =
    isDocMbtiOnly && current && isMcqQuestion(current) && isMbtiDocWarningId(current.id) && !dismissedWarningIds.includes(current.id);
  const mbtiEvalConfig = useMemo(
    () =>
      ({
        version: 1,
        tests: [],
        questions,
        mbtiProfiles: {} as EvalConfig["mbtiProfiles"],
        zodiacProfiles: {} as EvalConfig["zodiacProfiles"],
        comboRules: { A: [], B: [] },
        disclaimer: "",
        abAllocation: {}
      }) as EvalConfig,
    [questions]
  );
  const mbtiAnalysis = useMemo(
    () => (isDocMbtiOnly ? buildMbtiAnalysis(mbtiEvalConfig, answers) : undefined),
    [answers, isDocMbtiOnly, mbtiEvalConfig]
  );
  const mbtiReport = useMemo(
    () => (isDocMbtiOnly && mbtiAnalysis ? buildMbtiDocReport(mbtiEvalConfig, answers, mbtiAnalysis) : undefined),
    [answers, isDocMbtiOnly, mbtiAnalysis, mbtiEvalConfig]
  );

  useEffect(() => {
    const raw = localStorage.getItem(answerStorageKey(test.slug));
    const personalizationRaw = localStorage.getItem(PERSONALIZATION_OPT_OUT_KEY);

    if (personalizationRaw === "1") {
      setPersonalizationOptOut(true);
    }

    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as LegacyDraft;
      setAnswers(parsed.answers ?? {});
      setDateDrafts(parsed.dateDrafts ?? {});
      setIndex(Math.max(0, Math.min(parsed.index ?? 0, Math.max(0, questions.length - 1))));
      setSessionId(parsed.sessionId ?? null);
      setDismissedWarningIds(parsed.dismissedWarningIds ?? []);
      if ((parsed.index ?? 0) > 0 || Object.keys(parsed.answers ?? {}).length > 0) {
        setStarted(true);
        setAgeConfirmed(true);
        setBirthConsent(true);
      }
    } catch {
      localStorage.removeItem(answerStorageKey(test.slug));
    }
  }, [questions.length, test.slug]);

  useEffect(() => {
    const draft: LegacyDraft = { sessionId, answers, index, dateDrafts, dismissedWarningIds };
    localStorage.setItem(answerStorageKey(test.slug), JSON.stringify(draft));
  }, [answers, dateDrafts, dismissedWarningIds, index, sessionId, test.slug]);

  useEffect(() => {
    if (personalizationOptOut) {
      localStorage.setItem(PERSONALIZATION_OPT_OUT_KEY, "1");
      localStorage.removeItem(REMINDER_REF);
      return;
    }

    localStorage.removeItem(PERSONALIZATION_OPT_OUT_KEY);
  }, [personalizationOptOut]);

  useEffect(() => {
    if (!started || sessionId) {
      return;
    }

    const run = async () => {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testSlug: test.slug, ...visitContext })
      });
      const data = await response.json();
      if (response.ok) {
        setSessionId(data.sessionId);
      }
    };

    void run();
  }, [sessionId, started, test.slug, visitContext]);

  const startQuiz = () => {
    if (!ageConfirmed) {
      setError("开始前请先确认年龄提示。");
      return;
    }

    if (hasBirthInputs && !birthConsent) {
      setError("开始前请先确认出生信息使用说明。");
      return;
    }

    setStarted(true);
    setError("");
  };

  const onRestart = () => {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm("确定重新开始吗？当前进度会被清空。");
      if (!confirmed) {
        return;
      }
    }

    setStarted(false);
    setAnswers({});
    setDateDrafts({});
    setIndex(0);
    setSessionId(null);
    setDismissedWarningIds([]);
    setAgeConfirmed(false);
    setBirthConsent(false);
    setError("");
    localStorage.removeItem(answerStorageKey(test.slug));
  };

  const pickDatePart = (questionId: string, field: keyof DateDraft, value: string) => {
    const nextDraft = normalizeDateDraft({
      ...(dateDrafts[questionId] ?? parseDateDraft(answers[questionId])),
      [field]: value
    });
    const nextValue = draftToDateValue(nextDraft);

    setDateDrafts((previous) => ({ ...previous, [questionId]: nextDraft }));
    setAnswers((previous) => {
      const next = { ...previous };
      if (nextValue) {
        next[questionId] = nextValue;
      } else {
        delete next[questionId];
      }
      return next;
    });
    setError("");
  };

  const pickAnswer = (questionId: string, optionId: string) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    setAnswers(nextAnswers);
    setError("");
    if (index < questions.length - 1) {
      setIndex((previous) => previous + 1);
      return;
    }

    submit(nextAnswers);
  };

  const skipQuestion = () => {
    setError("");
    if (index < questions.length - 1) {
      setIndex((previous) => previous + 1);
      return;
    }
    submit();
  };

  const submit = (submittedAnswers: AnswerMap = answers) => {
    startTransition(async () => {
      try {
        const response = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            testSlug: test.slug,
            sessionId,
            answers: submittedAnswers,
            birthDate: submittedAnswers.zodiac_date,
            birthTime: submittedAnswers.birth_time || undefined,
            ...visitContext
          })
        });
        const data = (await response.json()) as { shareCode?: string; error?: string };
        if (!response.ok || !data.shareCode) {
          throw new Error(data.error || "提交失败");
        }

        localStorage.removeItem(answerStorageKey(test.slug));
        router.replace(`/result/${data.shareCode}`);
      } catch (submitFailure) {
        setError(submitFailure instanceof Error ? submitFailure.message : "提交失败");
      }
    });
  };

  const onNext = () => {
    if (!current) {
      return;
    }

    if (!answers[current.id] && current.type !== "time") {
      setError(current.type === "date" ? "请先填写日期。" : "请先完成本题。");
      return;
    }

    if (current.type === "time" && !answers[current.id]) {
      setAnswers((previous) => ({ ...previous, [current.id]: "12:00" }));
    }

    if (index >= questions.length - 1) {
      submit();
      return;
    }

    setIndex((previous) => previous + 1);
    setError("");
  };

  if (!current) {
    return (
      <div className="apple-card">
        <p className="text-sm text-slate-600">当前测试暂无可用题目。</p>
        <div className="mt-4">
          <Link href="/" className="apple-btn">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  if (!started) {
    return (
      <SharedIntro
        test={test}
        disclaimer={disclaimer}
        hasBirthInputs={hasBirthInputs}
        contractLines={
          isDocMbtiOnly
            ? [
                "这套题里有一些会让你难受的情境。",
                "我们不是在审判你，也不在猜你是好人还是坏人。",
                "我们只是想看看，在没有正确答案的地方，你会往哪个方向走。",
                "越诚实，结果越准，这不是套话，是这类测试唯一能准的前提。",
                "你可以随时跳过任何一题，也可以随时关掉。"
              ]
            : undefined
        }
        stages={stages.map((stage) => ({
          label: stage.label,
          detail: isDocMbtiOnly
            ? `${stage.label}会按文档版结构输出四维解读和 3 个关键选择。`
            : `${stage.label}相关内容会在答完后生成结果。`,
          count: stage.count
        }))}
        ageConfirmed={ageConfirmed}
        birthConsent={birthConsent}
        personalizationOptOut={personalizationOptOut}
        onAgeChange={setAgeConfirmed}
        onBirthConsentChange={setBirthConsent}
        onPersonalizationChange={setPersonalizationOptOut}
        onStart={startQuiz}
        startLabel={Object.keys(answers).length > 0 ? "继续测试" : isDocMbtiOnly ? "我准备好了" : "开始测试"}
        error={error}
      />
    );
  }

  return (
    <section className="quiz-screen">
      <StageProgress
        title={isDocMbtiOnly ? "MBTI风格测试" : getQuestionSectionLabel(current.section)}
        detail={isDocMbtiOnly ? "按直觉选，不需要把自己修饰得特别正确。" : "按直觉作答即可。"}
        stage={index + 1}
        total={questions.length}
        progress={((index + 1) / Math.max(1, questions.length)) * 100}
        subLabel={isDocMbtiOnly ? `MBTI ${index + 1}/${getMbtiDocQuestionCount()}` : `第 ${index + 1}/${questions.length} 题`}
      />

      {warningActive ? (
        <div className="apple-card quiz-question-card">
          <p className="text-sm text-slate-500">重题过渡卡</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">深呼吸，下一题可能让你不舒服。</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">这很正常。越诚实，结果越像你。</p>
          <button
            onClick={() =>
              setDismissedWarningIds((previous) => (current && !previous.includes(current.id) ? [...previous, current.id] : previous))
            }
            className="apple-btn-primary mt-5"
          >
            继续这题
          </button>
        </div>
      ) : (
        <div className="apple-card quiz-question-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-500">
              {isDocMbtiOnly ? `MBTI · 第 ${index + 1} 题` : `${getQuestionSectionLabel(current.section)} · 第 ${index + 1} 题`}
            </div>
            <Link href="/" className="apple-btn-ghost">
              返回首页
            </Link>
          </div>

          {isDocMbtiOnly && isMcqQuestion(current) ? (
            <>
              <p className="mt-4 text-sm text-slate-500">{current.tag}</p>
              <h2 className="mt-2 text-[20px] font-medium leading-[1.55] text-slate-900 md:text-[22px]">{current.stem ?? current.text}</h2>
            </>
          ) : (
            <h2 className="mt-4 text-[20px] font-medium leading-[1.55] text-slate-900 md:text-[22px]">{current.text}</h2>
          )}

          {isDateQuestion(current) ? (
          <div className="birth-date-grid mt-6">
            <select
              value={currentDateDraft.year}
              onChange={(event) => pickDatePart(current.id, "year", event.target.value)}
              onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
              className="apple-input !mt-0"
            >
              <option value="">年份</option>
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year} 年
                </option>
              ))}
            </select>
            <select
              value={currentDateDraft.month}
              onChange={(event) => pickDatePart(current.id, "month", event.target.value)}
              onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
              className="apple-input !mt-0"
            >
              <option value="">月份</option>
              {Array.from({ length: 12 }, (_, idx) => `${idx + 1}`.padStart(2, "0")).map((month) => (
                <option key={month} value={month}>
                  {Number(month)} 月
                </option>
              ))}
            </select>
            <select
              value={currentDateDraft.day}
              onChange={(event) => pickDatePart(current.id, "day", event.target.value)}
              onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
              className="apple-input !mt-0"
            >
              <option value="">日期</option>
              {dayOptions.map((day) => (
                <option key={day} value={day}>
                  {Number(day)} 日
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {isTimeQuestion(current) ? (
          <div className="mt-5">
            <input
              type="time"
              value={answers[current.id] ?? ""}
              onChange={(event) => {
                setAnswers((previous) => ({ ...previous, [current.id]: event.target.value }));
                setError("");
              }}
              onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
              className="apple-input"
            />
            <p className="mt-2 text-xs text-slate-500">留空时会按 12:00 估算。</p>
          </div>
        ) : null}

          {isLikertQuestion(current) ? (
          <LikertScale
            question={current}
            value={answers[current.id]}
            onSelect={(answerId) => pickAnswer(current.id, answerId)}
          />
        ) : null}

          {isMcqQuestion(current) ? (
          <div className="mt-6 space-y-2 md:space-y-3">
            {current.options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => pickAnswer(current.id, option.id)}
                aria-pressed={answers[current.id] === option.id}
                className={`apple-option w-full text-left ${answers[current.id] === option.id ? "is-selected" : ""}`}
              >
                {isDocMbtiOnly ? <span className="block text-sm text-slate-500">{option.letter ?? option.id}</span> : null}
                <span className="mt-1 block text-base font-medium text-slate-900">{option.text ?? option.label}</span>
              </button>
            ))}
          </div>
        ) : null}

          {error ? <p className="mt-3 text-sm text-red-500">{error}</p> : null}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button onClick={() => setIndex((previous) => Math.max(0, previous - 1))} className="apple-btn" disabled={index === 0}>
          上一题
        </button>
        {isDocMbtiOnly && !warningActive ? (
          <button onClick={skipQuestion} className="apple-btn">
            跳过本题
          </button>
        ) : null}
        {!isMcqQuestion(current) && !isLikertQuestion(current) ? (
          <button onClick={onNext} className="apple-btn-primary" disabled={isPending}>
            {index < questions.length - 1 ? "下一题" : "提交结果"}
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-slate-500">
        <button onClick={onRestart} className="transition hover:text-slate-900">
          重新开始
        </button>
        <Link href="/about" className="transition hover:text-slate-900">
          关于我们
        </Link>
      </div>
    </section>
  );
}

export function QuizClient({
  test,
  questions,
  disclaimer,
  previewConfig
}: {
  test: TestMeta;
  questions: Question[];
  disclaimer: string;
  previewConfig: PreviewConfig;
}) {
  const hasBirthInputs = useMemo(
    () => questions.some((question) => question.type === "date" || question.type === "time" || question.type === "location"),
    [questions]
  );

  if (test.slug === "quick-star-mbti") {
    return <BirthDrivenQuizClient test={test} questions={questions} disclaimer={disclaimer} previewConfig={previewConfig} />;
  }

  return <LegacyQuizClient test={test} questions={questions} disclaimer={disclaimer} />;
}
