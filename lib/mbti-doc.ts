import mbtiDocData from "../data/mbti-doc.json";
import type {
  AnswerMap,
  EvalConfig,
  MbtiAnalysis,
  MbtiAxis,
  MbtiAxisScore,
  MbtiAxisScores,
  MbtiHonesty,
  MbtiKeyChoice,
  MbtiOptionScore,
  MbtiReport,
  McqQuestion,
  Question,
  QuestionOption,
  TestMeta
} from "./schema";

type MbtiDocData = {
  version: string;
  contractLines: string[];
  recommendedOrder: string[];
  warningIds: string[];
  honestyIds: string[];
  questions: McqQuestion[];
};

function normalizeDocQuestion(question: McqQuestion): McqQuestion {
  const normalizedDimension = question.dimension === "缓冲" ? "buffer" : question.dimension;

  return {
    ...question,
    dimension: normalizedDimension,
    options: question.options.map((option) => ({ ...option }))
  };
}

const typedMbtiDocData = {
  ...(mbtiDocData as MbtiDocData),
  questions: (mbtiDocData as MbtiDocData).questions.map(normalizeDocQuestion)
};

const axisOrder: MbtiAxis[] = ["EI", "NS", "TF", "JP"];
const docQuestionMap = new Map(typedMbtiDocData.questions.map((question) => [question.id, question]));
const docQuestionIdSet = new Set(typedMbtiDocData.recommendedOrder);
const docWarningIdSet = new Set(typedMbtiDocData.warningIds);
const docHonestyIdSet = new Set(typedMbtiDocData.honestyIds);

const defaultLetterByAxis: Record<MbtiAxis, string> = {
  EI: "E",
  NS: "N",
  TF: "T",
  JP: "J"
};

const axisLetterMeta: Record<MbtiAxis, { left: string; right: string }> = {
  EI: { left: "E", right: "I" },
  NS: { left: "N", right: "S" },
  TF: { left: "T", right: "F" },
  JP: { left: "J", right: "P" }
};

const axisLabelMap: Record<MbtiAxis, string> = {
  EI: "外向 / 内向",
  NS: "直觉 / 实感",
  TF: "思考 / 情感",
  JP: "判断 / 感知"
};

const sideInterpretationMap: Record<string, string> = {
  E: "你更愿意把冲击放回人与人的连接里处理。",
  I: "你更倾向先退回自己的空间里消化，再决定是否回应外界。",
  N: "你会自然去看这件事背后的结构、权力关系和长期后果。",
  S: "你会先抓住眼前发生了什么，以及谁正在具体承受它。",
  T: "你会先守住边界、规则和事实，不急着把情绪放在最前面。",
  F: "你会先把人的处境放进判断里，不愿把关系成本假装看不见。",
  J: "你更想尽快收口、定性和处理完，悬着会持续消耗你。",
  P: "你更能带着不确定往前走，不会急着逼自己立刻下结论。"
};

const axisNarrativeBoneMap: Record<string, string> = {
  E: "你恢复能量的方式是和人在一起。孤独对你不是休息而是消耗。",
  I: "你恢复能量的方式是独处。热闹对你不是补给而是账单。",
  N: "你看到一件事的时候，脑子会自动跳到它背后的结构、规律、代际、系统。你累的地方也在这，你很难只看一件事。",
  S: "你信任眼睛看到的、手摸到的、此刻在场的。这让你落地，也让你偶尔错过更大的图景。",
  T: "你做决定靠“这对不对”而不是“这会让谁难过”。你不是没有感情，你只是把感情放在决策之后。",
  F: "你做决定靠“这会让谁难过”而不是“这对不对”。你不是感性到不讲道理，你只是把“谁在哭”放进了理性公式。",
  J: "事情没收尾你会难受。你不是控制欲强，你只是需要“结束”才能睡觉。",
  P: "你能忍受悬着。不是因为你不在乎，是因为你知道很多事本来就没有答案，强行收尾反而是另一种伤害。"
};

const balancedNarrativeMap: Record<MbtiAxis, string> = {
  EI: "你在靠近人和退回自己之间没有明显偏向。场景安全时你能外放，受伤时也会很快收回来。",
  NS: "你会在现场细节和背后结构之间来回切换，很难说自己只靠其中一套系统判断世界。",
  TF: "你既会看边界和对错，也会看人会不会因此受伤。这个维度上你不是单一路线。",
  JP: "你既需要某种收口，也能容忍局面暂时悬着。你不是特别爱定性，也不是完全放任不管。"
};

const subtitleMap: Record<string, string> = {
  INTJ: "脑子已经写完方案，嘴上还没开始打招呼的人",
  INTP: "会把问题拆到只剩骨架，但不急着收尾的人",
  ENTJ: "连情绪都想顺手做成项目管理的人",
  ENTP: "边拆台边想新路，吵着吵着就把局面点亮的人",
  INFJ: "一边共情一边旁观，心里已经写了第二版注释的人",
  INFP: "表面看着安静，内心其实在保护一整个价值宇宙的人",
  ENFJ: "能把别人情绪接住，也想顺手把场子扶正的人",
  ENFP: "情绪、灵感和关系一起涌上来时最像自己的人",
  ISTJ: "会在算命摊前把题认真读三遍的人",
  ISFJ: "习惯先照顾别人，再回头确认自己有没有疼的人",
  ESTJ: "哪怕来做娱乐测试，也想把流程走完整的人",
  ESFJ: "会先看这件事让谁难堪，再决定自己怎么站的人",
  ISTP: "心里已经有答案，但不打算立刻解释给所有人听的人",
  ISFP: "不爱吵，但会用自己的方式把界限留住的人",
  ESTP: "人在现场、脑子也在现场，先把局面撑过去的人",
  ESFP: "再难受也能先让场子别彻底塌掉的人"
};

const ambiguousSubtitle = "没那么容易被四个字母一下子判死的人";
const honestyMessage = "你可能比测试显示的更有棱角一点，下次更诚实一些，结果会更准。";
const precisionMessage = "你跳过了比较多的题，结果精度会下降。";

type AnsweredDocChoice = {
  orderIndex: number;
  question: McqQuestion;
  option: QuestionOption;
  score: MbtiOptionScore;
};

function getStrengthLabelFromPercent(percent: number): MbtiAxisScore["strength"] {
  if (percent < 18) {
    return "balanced";
  }
  if (percent < 40) {
    return "leaning";
  }
  if (percent < 68) {
    return "clear";
  }
  return "strong";
}

function normalizeAxisScore(
  axis: MbtiAxis,
  source?: Partial<MbtiAxisScore>
): MbtiAxisScore {
  const meta = axisLetterMeta[axis];
  const rawScore = Number(source?.rawScore ?? 0);
  const maxAbsScore = Math.max(1, Number(source?.maxAbsScore ?? 0));
  const strengthPercent = Math.round(Math.abs(rawScore) / maxAbsScore * 100);
  const typeLetter = rawScore > 0 ? meta.left : rawScore < 0 ? meta.right : meta.left;
  const displayLetter = rawScore === 0 ? "X" : typeLetter;
  const normalized = Math.max(-1, Math.min(1, rawScore / maxAbsScore));
  const percentLeft = Number.isFinite(source?.percentLeft)
    ? Number(source?.percentLeft)
    : Math.round(((normalized + 1) / 2) * 100);
  const percentRight = Number.isFinite(source?.percentRight)
    ? Number(source?.percentRight)
    : 100 - percentLeft;

  return {
    axis,
    leftLetter: meta.left,
    rightLetter: meta.right,
    typeLetter: source?.typeLetter ?? typeLetter,
    displayLetter: source?.displayLetter ?? displayLetter,
    rawScore,
    scenarioScore: Number(source?.scenarioScore ?? rawScore),
    maxAbsScore,
    percentLeft,
    percentRight,
    strengthPercent: Number(source?.strengthPercent ?? strengthPercent),
    strength: source?.strength ?? getStrengthLabelFromPercent(strengthPercent)
  };
}

function normalizeSnAxisScore(source: Partial<MbtiAxisScore>): MbtiAxisScore {
  const rawScore = -Number(source.rawScore ?? 0);
  const scenarioScore = -Number(source.scenarioScore ?? rawScore);
  const maxAbsScore = Math.max(1, Number(source.maxAbsScore ?? 0));
  const strengthPercent = Math.round(Math.abs(rawScore) / maxAbsScore * 100);
  const typeLetter = rawScore > 0 ? "N" : rawScore < 0 ? "S" : "N";
  const displayLetter = rawScore === 0 ? "X" : typeLetter;

  return {
    axis: "NS",
    leftLetter: "N",
    rightLetter: "S",
    typeLetter,
    displayLetter,
    rawScore,
    scenarioScore,
    maxAbsScore,
    percentLeft: Number(source.percentRight ?? 50),
    percentRight: Number(source.percentLeft ?? 50),
    strengthPercent: Number(source.strengthPercent ?? strengthPercent),
    strength: source.strength ?? getStrengthLabelFromPercent(strengthPercent)
  };
}

function getAnsweredDocChoices(answers: AnswerMap): AnsweredDocChoice[] {
  return typedMbtiDocData.recommendedOrder.flatMap((questionId, orderIndex) => {
    const selectedId = answers[questionId];
    const question = docQuestionMap.get(questionId);
    if (!selectedId || !question) {
      return [];
    }

    const option = question.options.find((item) => item.id === selectedId);
    if (!option?.score) {
      return [];
    }

    return [{ orderIndex, question, option, score: option.score }];
  });
}

function getAxisFromSide(side: MbtiOptionScore["side"]): MbtiAxis | undefined {
  switch (side) {
    case "E":
    case "I":
      return "EI";
    case "N":
    case "S":
      return "NS";
    case "T":
    case "F":
      return "TF";
    case "J":
    case "P":
      return "JP";
    default:
      return undefined;
  }
}

function describeRepresentativeChoice(choice: AnsweredDocChoice) {
  return `在「${choice.question.tag ?? choice.question.id}」里，你选了「${choice.option.text ?? choice.option.label}」。`;
}

function buildChoiceInterpretation(choice: AnsweredDocChoice) {
  const sideText = sideInterpretationMap[choice.score.side] ?? "这个选择更像你处理不适时的直觉路径。";
  const intensity = choice.score.weight >= 2 ? "而且力度很大" : choice.score.weight >= 1 ? "而且不是轻轻碰一下" : "哪怕只是轻轻偏了一点";
  return `${describeRepresentativeChoice(choice)} 这说明 ${sideText}${intensity}。`;
}

function buildNarrativeForAxis(axis: MbtiAxis, axisScore: MbtiAxisScore, answeredChoices: AnsweredDocChoice[]) {
  const representative = answeredChoices
    .filter((choice) => getAxisFromSide(choice.score.side) === axis)
    .sort((left, right) => {
      const byWeight = Math.abs(right.score.weight) - Math.abs(left.score.weight);
      if (byWeight !== 0) {
        return byWeight;
      }
      return left.orderIndex - right.orderIndex;
    })[0];

  const label = axisLabelMap[axis];
  const activeLetter = axisScore.displayLetter;
  const base =
    activeLetter === "X"
      ? balancedNarrativeMap[axis]
      : axisNarrativeBoneMap[activeLetter] ?? balancedNarrativeMap[axis];
  const balancedNote =
    axisScore.strengthPercent < 20 ? "你在这个维度上并不极端，两侧特质都有。" : undefined;
  const representativeChoice = representative ? describeRepresentativeChoice(representative) : undefined;

  const summary = [
    base,
    representative ? buildChoiceInterpretation(representative) : "",
    balancedNote ?? ""
  ]
    .filter(Boolean)
    .join(" ");

  return {
    axis,
    label,
    activeLetter,
    strengthPercent: axisScore.strengthPercent,
    summary,
    representativeChoice,
    balancedNote
  };
}

function buildHonesty(answers: AnswerMap): MbtiHonesty {
  const moralityChoiceCount = typedMbtiDocData.honestyIds.reduce((count, questionId) => {
    return answers[questionId] === "A" ? count + 1 : count;
  }, 0);

  let coefficient = 1;
  if (moralityChoiceCount === 4) {
    coefficient = 0.7;
  } else if (moralityChoiceCount === 3) {
    coefficient = 0.85;
  }

  return {
    coefficient,
    moralityChoiceCount,
    message: coefficient < 1 ? honestyMessage : undefined
  };
}

export const MBTI_DOC_ORDER = typedMbtiDocData.recommendedOrder;
export const MBTI_DOC_CONTRACT_LINES = typedMbtiDocData.contractLines;
export const MBTI_DOC_WARNING_IDS = typedMbtiDocData.warningIds;
export const MBTI_DOC_HONESTY_IDS = typedMbtiDocData.honestyIds;

export function isMbtiDocQuestionId(questionId: string) {
  return docQuestionIdSet.has(questionId);
}

export function isMbtiDocWarningId(questionId: string) {
  return docWarningIdSet.has(questionId);
}

export function isMbtiDocHonestyId(questionId: string) {
  return docHonestyIdSet.has(questionId);
}

export function isMbtiDocTestSlug(testSlug: string) {
  return testSlug === "quick-mbti" || testSlug === "quick-star-mbti";
}

export function getMbtiDocQuestionCount() {
  return typedMbtiDocData.recommendedOrder.length;
}

export function getMbtiDocQuestions(): McqQuestion[] {
  return typedMbtiDocData.recommendedOrder
    .map((questionId) => docQuestionMap.get(questionId))
    .filter((question): question is McqQuestion => Boolean(question))
    .map((question) => ({ ...question, options: question.options.map((option) => ({ ...option })) }));
}

export function getMbtiDocTestQuestionIds(includeBirthFields = false) {
  return includeBirthFields
    ? [...typedMbtiDocData.recommendedOrder, "zodiac_date", "birth_time", "birth_place"]
    : [...typedMbtiDocData.recommendedOrder];
}

export function buildMbtiDocTestMetaOverrides(test: TestMeta): TestMeta {
  if (test.slug === "quick-mbti") {
    return {
      ...test,
      name: "MBTI风格测试",
      description: "28 道单选情境题，按文档推荐顺序穿插重题与缓冲题，最后给你四维解读和 3 个关键选择。",
      version: "3.0.0",
      estimateMinutes: 5,
      questionIds: getMbtiDocTestQuestionIds(false)
    };
  }

  if (test.slug === "quick-star-mbti") {
    return {
      ...test,
      name: "五体系分段探索",
      description: "先完成 28 道 MBTI 情境题，再用出生信息直算星座、八字和星盘，最后抽三张塔罗牌。",
      version: "5.0.0",
      estimateMinutes: 8,
      questionIds: getMbtiDocTestQuestionIds(true)
    };
  }

  return test;
}

export function isMbtiDocQuestion(question: Question): question is McqQuestion {
  return question.type === "mcq" && question.section === "mbti" && isMbtiDocQuestionId(question.id);
}

export function normalizeMbtiAxisScores(axisScores?: Partial<Record<string, Partial<MbtiAxisScore>>>): MbtiAxisScores | undefined {
  if (!axisScores) {
    return undefined;
  }

  const normalized = {} as MbtiAxisScores;
  normalized.EI = normalizeAxisScore("EI", axisScores.EI);
  normalized.NS = axisScores.NS ? normalizeAxisScore("NS", axisScores.NS) : normalizeSnAxisScore(axisScores.SN ?? {});
  normalized.TF = normalizeAxisScore("TF", axisScores.TF);
  normalized.JP = normalizeAxisScore("JP", axisScores.JP);
  return normalized;
}

export function buildMbtiDocReport(
  _config: EvalConfig,
  answers: AnswerMap,
  analysis: MbtiAnalysis
): MbtiReport {
  const normalizedAxisScores = normalizeMbtiAxisScores(analysis.axisScores);
  const answeredChoices = getAnsweredDocChoices(answers);
  const skipCount = typedMbtiDocData.recommendedOrder.length - answeredChoices.length;
  const displayCode = analysis.displayCode;
  const subtitle = displayCode.includes("X") ? ambiguousSubtitle : subtitleMap[displayCode] ?? ambiguousSubtitle;
  const narratives = axisOrder.map((axis) => buildNarrativeForAxis(axis, normalizedAxisScores![axis], answeredChoices));
  const keyChoices = answeredChoices
    .filter((choice) => choice.question.dimension !== "buffer")
    .sort((left, right) => {
      const byWeight = Math.abs(right.score.weight) - Math.abs(left.score.weight);
      if (byWeight !== 0) {
        return byWeight;
      }
      return left.orderIndex - right.orderIndex;
    })
    .slice(0, 3)
    .map<MbtiKeyChoice>((choice) => ({
      questionId: choice.question.id,
      tag: choice.question.tag ?? choice.question.id,
      stem: choice.question.stem ?? choice.question.text,
      choiceLetter: choice.option.letter ?? choice.option.id,
      choiceText: choice.option.text ?? choice.option.label,
      side: choice.score.side,
      weight: choice.score.weight,
      interpretation: buildChoiceInterpretation(choice)
    }));
  const honesty = buildHonesty(answers);

  return {
    displayCode,
    subtitle,
    narratives,
    keyChoices,
    honesty,
    skipCount,
    precisionNote: skipCount > 5 ? precisionMessage : undefined
  };
}

export function getMbtiDocConvenienceFields(report: MbtiReport) {
  return {
    mbtiDisplayCode: report.displayCode,
    mbtiSubtitle: report.subtitle,
    mbtiNarratives: report.narratives,
    mbtiKeyChoices: report.keyChoices,
    mbtiHonesty: report.honesty,
    mbtiSkipCount: report.skipCount,
    mbtiPrecisionNote: report.precisionNote
  };
}

export function normalizeMbtiCodeFromAxisScores(axisScores?: MbtiAxisScores, fallback = "ENTJ") {
  if (!axisScores) {
    return fallback;
  }

  return axisOrder.map((axis) => axisScores[axis].typeLetter || defaultLetterByAxis[axis]).join("");
}
