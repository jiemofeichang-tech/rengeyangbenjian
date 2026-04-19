import type { EvalConfig, QuestionSection, StoredResult } from "./schema";

export type ResultEvidence = Record<
  QuestionSection,
  {
    title: string;
    items: string[];
    note?: string;
  }
>;

const likertLabelMap: Record<string, string> = {
  "1": "非常不同意",
  "2": "不同意",
  "3": "有点不同意",
  "4": "中立",
  "5": "有点同意",
  "6": "同意",
  "7": "非常同意"
};

function getQuestionTitle(section: QuestionSection) {
  switch (section) {
    case "mbti":
      return "为什么会得到这组 MBTI 风格";
    case "birth":
      return "为什么需要这组出生信息";
    case "zodiac":
      return "为什么会得到这组星座气质";
    case "tarot":
      return "为什么会得到这组塔罗结果";
    case "bazi":
      return "为什么会得到这组八字倾向";
    case "astro":
      return "为什么会得到这组星盘主轴";
    default:
      return "为什么会得到这组结果";
  }
}

export function buildResultEvidence(config: EvalConfig, stored: StoredResult): ResultEvidence {
  const evidence: ResultEvidence = {
    mbti: { title: getQuestionTitle("mbti"), items: [] },
    birth: {
      title: getQuestionTitle("birth"),
      items: [],
      note: "出生日期、出生时间和出生地只用于当次计算，分享结果不会暴露这些原始信息。"
    },
    zodiac: {
      title: getQuestionTitle("zodiac"),
      items: [],
      note: "太阳星座由当次输入的出生日期计算得出，结果页不保存出生日期原文。"
    },
    tarot: { title: getQuestionTitle("tarot"), items: [] },
    bazi: {
      title: getQuestionTitle("bazi"),
      items: [],
      note: "八字倾向会结合当次输入的出生信息计算，但结果存档不保留出生信息原文。"
    },
    astro: {
      title: getQuestionTitle("astro"),
      items: [],
      note: "星盘主轴会结合当次输入的出生信息计算，但结果存档不保留出生信息原文。"
    }
  };

  for (const question of config.questions) {
    if (!question.active) {
      continue;
    }

    const selectedId = stored.input.answers[question.id];
    if (!selectedId) {
      continue;
    }

    if (question.type === "likert") {
      const label = likertLabelMap[selectedId];
      if (label) {
        evidence[question.section].items.push(`${question.text}：${label}`);
      }
      continue;
    }

    if (question.type !== "mcq") {
      continue;
    }

    const option = question.options.find((item) => item.id === selectedId);
    if (!option) {
      continue;
    }

    evidence[question.section].items.push(`${question.stem ?? question.text}：${option.text ?? option.label}`);
  }

  return evidence;
}
