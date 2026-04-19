import type {
  AnswerMap,
  AstroProfile,
  BaziProfile,
  CareerProfile,
  ComboRule,
  EvalConfig,
  LikertQuestion,
  MbtiAnalysis,
  MbtiAxis,
  MbtiAxisScore,
  MbtiAxisScores,
  MbtiOptionScore,
  MbtiProfile,
  MbtiVector,
  McqQuestion,
  PersonalityInference,
  QuestionSection,
  TarotProfile,
  ZodiacProfile,
  ZodiacSign
} from "./schema";

type ScoreMap = Record<string, number>;

const mbtiAxisMeta: Record<
  MbtiAxis,
  {
    leftLetter: string;
    rightLetter: string;
  }
> = {
  EI: { leftLetter: "E", rightLetter: "I" },
  NS: { leftLetter: "N", rightLetter: "S" },
  TF: { leftLetter: "T", rightLetter: "F" },
  JP: { leftLetter: "J", rightLetter: "P" }
};

const likertScoreMap: Record<string, number> = {
  "1": -3,
  "2": -2,
  "3": -1,
  "4": 0,
  "5": 1,
  "6": 2,
  "7": 3
};

const zodiacEdges = [
  { month: 1, day: 20, sign: "Aquarius" },
  { month: 2, day: 19, sign: "Pisces" },
  { month: 3, day: 21, sign: "Aries" },
  { month: 4, day: 20, sign: "Taurus" },
  { month: 5, day: 21, sign: "Gemini" },
  { month: 6, day: 21, sign: "Cancer" },
  { month: 7, day: 23, sign: "Leo" },
  { month: 8, day: 23, sign: "Virgo" },
  { month: 9, day: 23, sign: "Libra" },
  { month: 10, day: 23, sign: "Scorpio" },
  { month: 11, day: 22, sign: "Sagittarius" },
  { month: 12, day: 22, sign: "Capricorn" }
];

const zodiacGroupMap: Record<ZodiacSign, "fire" | "earth" | "air" | "water"> = {
  Unknown: "water",
  Aries: "fire",
  Leo: "fire",
  Sagittarius: "fire",
  Taurus: "earth",
  Virgo: "earth",
  Capricorn: "earth",
  Gemini: "air",
  Libra: "air",
  Aquarius: "air",
  Cancer: "water",
  Scorpio: "water",
  Pisces: "water"
};

const zodiacHouseBoostMap: Record<ZodiacSign, string[]> = {
  Unknown: ["house_12", "house_4"],
  Aries: ["house_1", "house_10"],
  Taurus: ["house_2", "house_6"],
  Gemini: ["house_3", "house_11"],
  Cancer: ["house_4", "house_7"],
  Leo: ["house_5", "house_10"],
  Virgo: ["house_6", "house_3"],
  Libra: ["house_7", "house_11"],
  Scorpio: ["house_8", "house_12"],
  Sagittarius: ["house_9", "house_5"],
  Capricorn: ["house_10", "house_2"],
  Aquarius: ["house_11", "house_1"],
  Pisces: ["house_12", "house_8"]
};

const baziBaseKeys = ["bazi_wood", "bazi_fire", "bazi_earth", "bazi_metal", "bazi_water"];

const houseCareerMap: Record<string, { focus: string; roles: string[]; action: string }> = {
  house_1: {
    focus: "个人品牌与带队表达",
    roles: ["咨询顾问", "项目主理人", "业务负责人"],
    action: "优先争取需要亲自出面定义方向的项目。"
  },
  house_2: {
    focus: "资源整合与价值兑现",
    roles: ["商业分析", "客户成功", "财务规划"],
    action: "把你的判断能力绑定到预算、资源或收益指标上。"
  },
  house_3: {
    focus: "沟通传播与信息处理",
    roles: ["内容策划", "品牌传播", "培训讲师"],
    action: "用公开表达测试你的影响半径，例如写专栏或开分享会。"
  },
  house_4: {
    focus: "情绪容器与长期陪伴",
    roles: ["用户研究", "组织发展", "社区运营"],
    action: "选择能长期陪伴对象成长的岗位，而不是只做一次性交付。"
  },
  house_5: {
    focus: "创意输出与舞台感",
    roles: ["创意策划", "产品设计", "内容主理"],
    action: "把作品集做得更鲜明，让别人先看到你的风格。"
  },
  house_6: {
    focus: "流程治理与稳定交付",
    roles: ["运营经理", "项目经理", "质量管理"],
    action: "用一套可复制流程证明你的价值，而不是只靠临场发挥。"
  },
  house_7: {
    focus: "合作关系与谈判协同",
    roles: ["商务拓展", "伙伴生态", "顾问销售"],
    action: "多做跨团队项目，优势会在对齐和撮合中被放大。"
  },
  house_8: {
    focus: "深度策略与风险判断",
    roles: ["战略分析", "投研支持", "复杂项目顾问"],
    action: "优先积累处理高不确定问题的案例。"
  },
  house_9: {
    focus: "知识扩张与远景视角",
    roles: ["教育产品", "国际业务", "研究策划"],
    action: "把学习输出成体系内容，你的职业壁垒会更快形成。"
  },
  house_10: {
    focus: "职业目标与外部影响力",
    roles: ["团队管理", "产品负责人", "行业顾问"],
    action: "尽早定义三年后想占据的位置，再倒推当前选择。"
  },
  house_11: {
    focus: "社群链接与长期网络",
    roles: ["社群增长", "平台运营", "生态合作"],
    action: "把人脉经营成稳定网络，而不是零散联系人。"
  },
  house_12: {
    focus: "洞察整合与幕后支持",
    roles: ["研究分析", "心理内容", "策略支持"],
    action: "安排固定的独处输入时间，别把自己长期放在高噪音环境。"
  }
};

const elementCareerMap: Record<string, { label: string; roles: string[]; workStyle: string }> = {
  bazi_wood: {
    label: "木",
    roles: ["产品孵化", "教育培训", "用户增长"],
    workStyle: "需要看得到成长曲线和迭代空间，越有上升通道越能发挥。"
  },
  bazi_fire: {
    label: "火",
    roles: ["品牌传播", "市场拓展", "组织激励"],
    workStyle: "适合高反馈、高曝光的环境，成就感来自点燃他人和推动气氛。"
  },
  bazi_earth: {
    label: "土",
    roles: ["运营管理", "客户服务", "组织协调"],
    workStyle: "更适合稳定团队和长期项目，通过托底能力建立信任。"
  },
  bazi_metal: {
    label: "金",
    roles: ["数据分析", "财务风控", "制度治理"],
    workStyle: "擅长在标准、边界和结构中发力，越清晰的规则越容易出成绩。"
  },
  bazi_water: {
    label: "水",
    roles: ["研究咨询", "内容策划", "策略顾问"],
    workStyle: "适合信息密度高、需要观察和整合的岗位，不必强迫自己持续冲锋。"
  }
};

function joinList(items: string[]): string {
  return items.filter(Boolean).join("、");
}

function unique(items: string[]): string[] {
  return Array.from(new Set(items.filter(Boolean)));
}

function ensureBirthDate(dateIso: string) {
  const parts = dateIso.split("-").map((item) => Number(item));
  const [year, month, day] = parts;
  const monthMaxDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  if (
    !year ||
    !month ||
    !day ||
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > monthMaxDays[month - 1]
  ) {
    throw new Error("Invalid birthDate");
  }

  return { year, month, day };
}

function ensureBirthTime(timeText: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(timeText);
  if (!match) {
    throw new Error("Invalid birthTime");
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    throw new Error("Invalid birthTime");
  }

  return { hour, minute };
}

function addScore(scores: ScoreMap, key: string, value: number) {
  scores[key] = (scores[key] ?? 0) + value;
}

function isMbtiChoiceQuestion(
  question: EvalConfig["questions"][number]
): question is McqQuestion {
  return question.section === "mbti" && question.type === "mcq";
}

function isMbtiLikertQuestion(question: EvalConfig["questions"][number]): question is LikertQuestion {
  return question.section === "mbti" && question.type === "likert";
}

function getLikertScore(answerId: string) {
  return likertScoreMap[answerId];
}

function normalizeMbtiAxis(axis?: string | null): MbtiAxis | undefined {
  switch (axis) {
    case "EI":
      return "EI";
    case "NS":
    case "SN":
      return "NS";
    case "TF":
      return "TF";
    case "JP":
      return "JP";
    default:
      return undefined;
  }
}

function getAxisContributionFromSide(
  side: MbtiOptionScore["side"],
  weight: number
): { axis: MbtiAxis; delta: number } | null {
  switch (side) {
    case "E":
      return { axis: "EI", delta: weight };
    case "I":
      return { axis: "EI", delta: -weight };
    case "N":
      return { axis: "NS", delta: weight };
    case "S":
      return { axis: "NS", delta: -weight };
    case "T":
      return { axis: "TF", delta: weight };
    case "F":
      return { axis: "TF", delta: -weight };
    case "J":
      return { axis: "JP", delta: weight };
    case "P":
      return { axis: "JP", delta: -weight };
    default:
      return null;
  }
}

function getMbtiQuestionScore(question: LikertQuestion | McqQuestion, answers: AnswerMap) {
  const selectedId = answers[question.id];
  if (!selectedId) {
    return null;
  }

  if (question.type === "likert") {
    const axis = normalizeMbtiAxis(question.axis);
    if (!axis) {
      return null;
    }
    const score = getLikertScore(selectedId);
    if (!Number.isFinite(score)) {
      return null;
    }

    return {
      axis,
      delta: question.polarity === "reverse" ? -score : score,
      isScenario: false
    };
  }

  const option = question.options.find((item) => item.id === selectedId);
  if (!option) {
    return null;
  }

  if (option.score) {
    const contribution = getAxisContributionFromSide(option.score.side, Number(option.score.weight ?? 0));
    if (!contribution) {
      return null;
    }

    return {
      axis: contribution.axis,
      delta: contribution.delta,
      isScenario: question.dimension !== "buffer"
    };
  }

  const axis = normalizeMbtiAxis(question.axis ?? question.dimension);
  if (!axis) {
    return null;
  }

  const score = Number(option.weight[axis] ?? option.weight[question.axis ?? ""] ?? 0);
  if (!Number.isFinite(score)) {
    return null;
  }

  return {
    axis,
    delta: score,
    isScenario: true
  };
}

function getMbtiQuestionMaxAbs(question: LikertQuestion | McqQuestion) {
  if (question.type === "likert") {
    const axis = normalizeMbtiAxis(question.axis);
    return axis ? { axis, maxAbs: 3 } : null;
  }

  const optionScores = question.options
    .map((option) => {
      if (option.score) {
        const contribution = getAxisContributionFromSide(option.score.side, Number(option.score.weight ?? 0));
        return contribution ? { axis: contribution.axis, maxAbs: Math.abs(contribution.delta) } : null;
      }

      const axis = normalizeMbtiAxis(question.axis ?? question.dimension);
      if (!axis) {
        return null;
      }

      const score = Math.abs(Number(option.weight[axis] ?? option.weight[question.axis ?? ""] ?? 0));
      return Number.isFinite(score) ? { axis, maxAbs: score } : null;
    })
    .filter((item): item is { axis: MbtiAxis; maxAbs: number } => Boolean(item));

  if (optionScores.length === 0) {
    return null;
  }

  return optionScores.reduce((winner, item) => (item.maxAbs > winner.maxAbs ? item : winner));
}

function getMbtiStrength(ratio: number): MbtiAxisScore["strength"] {
  if (ratio < 0.18) {
    return "balanced";
  }
  if (ratio < 0.4) {
    return "leaning";
  }
  if (ratio < 0.68) {
    return "clear";
  }
  return "strong";
}

function buildSectionScores(
  config: EvalConfig,
  answers: AnswerMap,
  section: Extract<QuestionSection, "tarot" | "bazi" | "astro">
): ScoreMap {
  const scores: ScoreMap = {};

  for (const question of config.questions) {
    if (question.section !== section || question.type !== "mcq" || !question.active) continue;
    const chosenId = answers[question.id];
    if (!chosenId) continue;
    const option = question.options.find((item) => item.id === chosenId);
    if (!option) continue;

    for (const [axis, value] of Object.entries(option.weight)) {
      if (!Number.isFinite(value)) continue;
      addScore(scores, axis, Number(value));
    }
  }

  return scores;
}

function pickTopKey(keys: string[], scores: ScoreMap): string | undefined {
  if (keys.length === 0) {
    return undefined;
  }

  let winner = keys[0];
  let winnerScore = scores[winner] ?? 0;

  for (const key of keys.slice(1)) {
    const score = scores[key] ?? 0;
    if (score > winnerScore) {
      winner = key;
      winnerScore = score;
    }
  }

  return winner;
}

function buildBaziBaseScores(birthDate: string, birthTime: string): ScoreMap {
  const { year, month, day } = ensureBirthDate(birthDate);
  const { hour } = ensureBirthTime(birthTime);
  const scores: ScoreMap = {};
  const hourBucket = Math.floor(hour / 2);

  addScore(scores, baziBaseKeys[Math.abs(year) % 5], 2);
  addScore(scores, baziBaseKeys[(month + 1) % 5], 1);
  addScore(scores, baziBaseKeys[(day + 2) % 5], 1);
  addScore(scores, baziBaseKeys[hourBucket % 5], 1);

  return scores;
}

function buildAstroBaseScores(zodiac: ZodiacSign, birthTime: string): ScoreMap {
  const scores: ScoreMap = {};
  const zodiacBoosts = zodiacHouseBoostMap[zodiac] ?? zodiacHouseBoostMap.Unknown;
  const { hour } = ensureBirthTime(birthTime);
  const houseFromTime = `house_${(Math.floor(hour / 2) % 12) + 1}`;
  const mirroredHouse = `house_${((Math.floor(hour / 2) + 6) % 12) + 1}`;

  addScore(scores, houseFromTime, 2);
  addScore(scores, mirroredHouse, 1);
  zodiacBoosts.forEach((houseKey, index) => addScore(scores, houseKey, index === 0 ? 2 : 1));

  return scores;
}

function getBaziElementKey(element?: string) {
  switch (element) {
    case "木":
      return "bazi_wood";
    case "火":
      return "bazi_fire";
    case "土":
      return "bazi_earth";
    case "金":
      return "bazi_metal";
    case "水":
      return "bazi_water";
    default:
      return "bazi_water";
  }
}

function getMbtiCareerBase(mbtiCode: string) {
  const middle = `${mbtiCode[1] ?? ""}${mbtiCode[2] ?? ""}`;

  switch (middle) {
    case "NT":
      return {
        title: "战略开拓型路线",
        roles: ["产品策略", "商业咨询", "创新项目"],
        workStyle: "适合处理复杂问题、模糊方向和高自主度任务。",
        summary: "你的职业优势在于看清结构、定义方向，并推动复杂系统往前走。"
      };
    case "NF":
      return {
        title: "内容连接型路线",
        roles: ["内容策划", "教育培训", "组织发展"],
        workStyle: "适合兼顾价值感与人际连接的环境。",
        summary: "你更容易在帮助别人理解、成长或产生共鸣的工作中找到长期动力。"
      };
    case "SJ":
      return {
        title: "稳定交付型路线",
        roles: ["项目管理", "运营治理", "客户成功"],
        workStyle: "适合目标清晰、流程稳定、责任边界明确的岗位。",
        summary: "你的优势在于让事情稳定落地，把复杂协作变成可执行流程。"
      };
    case "SP":
      return {
        title: "体验增长型路线",
        roles: ["商务拓展", "活动运营", "体验设计"],
        workStyle: "适合节奏快、反馈直接、能边做边试的环境。",
        summary: "你在捕捉机会、试错迭代和推动现场反馈上更有优势。"
      };
    default:
      return {
        title: "综合探索型路线",
        roles: ["通才岗位", "项目协调", "跨职能支持"],
        workStyle: "先通过小项目确认自己的持续投入点，再逐步收敛方向。",
        summary: "你的结果更适合先看综合倾向，不必急着把自己锁定在单一赛道。"
      };
  }
}

export function getZodiacSign(dateIso: string): ZodiacSign {
  const { month, day } = ensureBirthDate(dateIso);

  let sign: ZodiacSign = "Capricorn";
  for (const edge of zodiacEdges) {
    if (month > edge.month || (month === edge.month && day >= edge.day)) {
      sign = edge.sign as ZodiacSign;
      continue;
    }
    break;
  }
  return sign;
}

export function getZodiacGroup(sign: ZodiacSign): "fire" | "earth" | "air" | "water" {
  return zodiacGroupMap[sign];
}

export function getMbtiType(scores: MbtiVector): string {
  const e = scores.EI >= 0 ? "E" : "I";
  const n = scores.NS >= 0 ? "N" : "S";
  const t = scores.TF >= 0 ? "T" : "F";
  const j = scores.JP >= 0 ? "J" : "P";
  return `${e}${n}${t}${j}`;
}

export function buildMbtiAnalysis(config: EvalConfig, answers: AnswerMap): MbtiAnalysis {
  const vector: MbtiVector = { EI: 0, NS: 0, TF: 0, JP: 0 };
  const scenarioScores: MbtiVector = { EI: 0, NS: 0, TF: 0, JP: 0 };
  const maxAbsScores: MbtiVector = { EI: 0, NS: 0, TF: 0, JP: 0 };

  for (const question of config.questions) {
    if (!question.active || (!isMbtiChoiceQuestion(question) && !isMbtiLikertQuestion(question))) {
      continue;
    }

    const maxContribution = getMbtiQuestionMaxAbs(question);
    if (maxContribution) {
      maxAbsScores[maxContribution.axis] += maxContribution.maxAbs;
    }

    const contribution = getMbtiQuestionScore(question, answers);
    if (!contribution) {
      continue;
    }

    vector[contribution.axis] += contribution.delta;
    if (contribution.isScenario) {
      scenarioScores[contribution.axis] += contribution.delta;
    }
  }

  const axisOrder: MbtiAxis[] = ["EI", "NS", "TF", "JP"];
  const axisScores = {} as MbtiAxisScores;
  let stabilityTotal = 0;

  for (const axis of axisOrder) {
    const meta = mbtiAxisMeta[axis];
    const rawScore = vector[axis];
    const maxAbsScore = Math.max(1, maxAbsScores[axis]);
    const normalized = Math.max(-1, Math.min(1, rawScore / maxAbsScore));
    const typeLetter = rawScore > 0 ? meta.leftLetter : rawScore < 0 ? meta.rightLetter : meta.leftLetter;
    const displayLetter = rawScore === 0 ? "X" : typeLetter;

    const percentLeft = Math.round(((normalized + 1) / 2) * 100);
    const percentRight = 100 - percentLeft;
    const strength = getMbtiStrength(Math.abs(normalized));
    const strengthPercent = Math.round(Math.abs(normalized) * 100);
    stabilityTotal += Math.abs(normalized);

    axisScores[axis] = {
      axis,
      leftLetter: meta.leftLetter,
      rightLetter: meta.rightLetter,
      typeLetter,
      displayLetter,
      rawScore,
      scenarioScore: scenarioScores[axis],
      maxAbsScore,
      percentLeft,
      percentRight,
      strengthPercent,
      strength
    };
  }

  return {
    code: axisOrder.map((axis) => axisScores[axis].typeLetter).join(""),
    displayCode: axisOrder.map((axis) => axisScores[axis].displayLetter).join(""),
    vector,
    axisScores,
    stability: Math.round((stabilityTotal / axisOrder.length) * 100)
  };
}

export function buildMbtiVector(config: EvalConfig, answers: AnswerMap): MbtiVector {
  return buildMbtiAnalysis(config, answers).vector;
}

export function getMbtiTypeFromAxisScores(axisScores: MbtiAxisScores): string {
  return ["EI", "NS", "TF", "JP"].map((axis) => axisScores[axis as MbtiAxis].typeLetter).join("");
}

export function getMbtiAxisScore(axisScores: MbtiAxisScores, axis: MbtiAxis) {
  return axisScores[axis];
}

export function getMbtiStability(axisScores: MbtiAxisScores) {
  const ratios = (Object.values(axisScores) as MbtiAxisScore[]).map((axisScore) =>
    Math.abs(axisScore.rawScore / Math.max(1, axisScore.maxAbsScore))
  );
  if (ratios.length === 0) {
    return 0;
  }

  return Math.round((ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) * 100);
}

export function getTarotKey(config: EvalConfig, answers: AnswerMap): string | undefined {
  const tarotProfiles = config.tarotProfiles ?? {};
  return pickTopKey(Object.keys(tarotProfiles), buildSectionScores(config, answers, "tarot"));
}

export function getBaziKey(
  config: EvalConfig,
  answers: AnswerMap,
  birthDate?: string,
  birthTime?: string
): string | undefined {
  const baziProfiles = config.baziProfiles ?? {};
  const keys = Object.keys(baziProfiles);
  if (keys.length === 0) {
    return undefined;
  }

  const scores = buildSectionScores(config, answers, "bazi");
  if (birthDate && birthTime) {
    for (const [key, value] of Object.entries(buildBaziBaseScores(birthDate, birthTime))) {
      addScore(scores, key, value);
    }
  }

  return pickTopKey(keys, scores);
}

export function getAstroKey(
  config: EvalConfig,
  answers: AnswerMap,
  zodiac: ZodiacSign,
  birthTime?: string
): string | undefined {
  const astroProfiles = config.astroProfiles ?? {};
  const keys = Object.keys(astroProfiles);
  if (keys.length === 0) {
    return undefined;
  }

  const scores = buildSectionScores(config, answers, "astro");
  if (birthTime) {
    for (const [key, value] of Object.entries(buildAstroBaseScores(zodiac, birthTime))) {
      addScore(scores, key, value);
    }
  }

  return pickTopKey(keys, scores);
}

export function evaluateComboRule(
  config: EvalConfig,
  mbtiCode: string,
  zodiac: ZodiacSign,
  variant: "A" | "B"
) {
  const rules = config.comboRules[variant] ?? config.comboRules.A;
  const zodiacGroup = getZodiacGroup(zodiac);

  for (const rule of rules) {
    const fn = new Function(
      "mbti",
      "zodiac",
      "zodiacGroup",
      "startsWith",
      "includes",
      `return (${rule.condition});`
    );
    const matched = Boolean(
      fn(
        mbtiCode,
        zodiac,
        zodiacGroup,
        (value: string, prefix: string) => value.startsWith(prefix),
        (value: string, part: string) => value.includes(part)
      )
    );
    if (matched) {
      return rule;
    }
  }
  return rules[0];
}

export function buildCareerProfile(input: {
  mbtiCode: string;
  mbtiProfile: MbtiProfile;
  zodiacProfile: ZodiacProfile;
  tarotProfile?: TarotProfile;
  baziProfile?: BaziProfile;
  astroKey?: string;
  astroProfile?: AstroProfile;
}): CareerProfile {
  const mbtiBase = getMbtiCareerBase(input.mbtiCode);
  const astroBase = input.astroKey ? houseCareerMap[input.astroKey] ?? houseCareerMap.house_10 : houseCareerMap.house_10;
  const elementBase =
    (input.baziProfile && elementCareerMap[getBaziElementKey(input.baziProfile.element)]) ??
    elementCareerMap.bazi_water;
  const suitedRoles = unique([...mbtiBase.roles, ...astroBase.roles, ...elementBase.roles]).slice(0, 5);
  const tarotHint = input.tarotProfile
    ? `塔罗落点更像“${input.tarotProfile.cardName}”，说明你在关键节点适合用 ${input.tarotProfile.guidance}`
    : "";

  return {
    title: `${astroBase.focus}型职业规划`,
    summary: `${mbtiBase.summary} 结合${input.zodiacProfile.title}的气质，你更适合把优势放在“${astroBase.focus}”这条线上。${tarotHint}`.trim(),
    suitedRoles,
    workStyle: `${mbtiBase.workStyle} ${elementBase.workStyle}`.trim(),
    nextStep: `${astroBase.action} 近期可以优先尝试：${joinList(suitedRoles.slice(0, 3))}。`
  };
}

export function buildPersonalityInference(input: {
  mbtiCode: string;
  zodiacLabel: string;
  mbtiProfile: MbtiProfile;
  zodiacProfile: ZodiacProfile;
  comboProfile: ComboRule;
  tarotProfile?: TarotProfile;
  baziProfile?: BaziProfile;
  astroProfile?: AstroProfile;
}): PersonalityInference {
  const tarotSummary = input.tarotProfile
    ? `塔罗呈现出“${input.tarotProfile.cardName}”主题，说明你在重大选择前会倾向 ${input.tarotProfile.guidance}`
    : "";
  const baziSummary = input.baziProfile
    ? `五行偏${input.baziProfile.element}，常见表现是 ${input.baziProfile.energy}`
    : "";
  const astroSummary = input.astroProfile
    ? `星盘更强调${input.astroProfile.houseName}，提醒你在人生议题里会持续关注 ${input.astroProfile.summary}`
    : "";

  return {
    title: `${input.mbtiCode} × ${input.zodiacLabel} 综合画像`,
    summary: [input.mbtiProfile.summary, input.zodiacProfile.summary, tarotSummary, baziSummary, astroSummary]
      .filter(Boolean)
      .join(" "),
    coreDrive: `你核心的驱动力通常来自“把${input.comboProfile.communication.replace("。", "")}”这件事做成，并从中建立掌控感。`,
    stressSignal: `${input.comboProfile.emotionTrigger} ${input.baziProfile?.blindSpots[0] ? `失衡时也可能表现为${input.baziProfile.blindSpots[0]}。` : ""}`.trim(),
    relationshipAdvice: `${input.comboProfile.relationship} ${input.astroProfile ? `另外，${input.astroProfile.growthTip}` : ""}`.trim()
  };
}
