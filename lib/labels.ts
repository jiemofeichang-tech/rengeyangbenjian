import type { MbtiAxis, MbtiAxisScore, MbtiStrength, QuestionSection, TestSlug, ZodiacSign } from "./schema";

const zodiacLabelMap: Record<ZodiacSign, string> = {
  Unknown: "待定",
  Aries: "白羊座",
  Taurus: "金牛座",
  Gemini: "双子座",
  Cancer: "巨蟹座",
  Leo: "狮子座",
  Virgo: "处女座",
  Libra: "天秤座",
  Scorpio: "天蝎座",
  Sagittarius: "射手座",
  Capricorn: "摩羯座",
  Aquarius: "水瓶座",
  Pisces: "双鱼座"
};

const testNameMap: Record<TestSlug, string> = {
  "quick-star-mbti": "综合人格探索",
  "quick-mbti": "MBTI风格测试",
  "quick-zodiac": "星座速测"
};

const sectionLabelMap: Record<QuestionSection, string> = {
  mbti: "MBTI 风格",
  birth: "出生信息",
  zodiac: "星座",
  tarot: "塔罗",
  bazi: "生辰八字",
  astro: "星盘与宫位"
};

const mbtiAxisLabelMap: Record<MbtiAxis, string> = {
  EI: "外向 / 内向",
  NS: "直觉 / 实感",
  TF: "思考 / 情感",
  JP: "判断 / 感知"
};

const mbtiStrengthLabelMap: Record<MbtiStrength, string> = {
  balanced: "比较均衡",
  leaning: "轻微偏向",
  clear: "偏向明显",
  strong: "偏好很强"
};

const mbtiAxisInsightMap: Record<MbtiAxis, Record<string, string>> = {
  EI: {
    E: "你更容易在互动里启动节奏，也更愿意把想法放到外部空间里试出来。",
    I: "你更需要先在自己的节奏里整理想法，再决定什么时候把它分享出去。",
    X: "你在这个维度上没有明显站到单边，靠近人和退回自己都会出现。"
  },
  NS: {
    N: "你更容易先看到趋势、隐含意义和未来可能，会自然把信息往更远处延展。",
    S: "你更相信已发生和可验证的信息，做判断时会先抓住细节与现实条件。",
    X: "你会在背后结构和眼前细节之间来回切换，很难只靠一套方式判断。"
  },
  TF: {
    T: "你更习惯先看标准、逻辑和边界，倾向把问题本身讲清楚再处理情绪。",
    F: "你更容易先感受到人和关系的状态，会把是否被理解放进判断里一起考量。",
    X: "你会同时看边界和人，这个维度上并不容易被一句话定死。"
  },
  JP: {
    J: "你更安心于清晰结构、节奏和收口标准，越接近落地越希望边界明确。",
    P: "你更擅长在变化里边走边调，保留机动空间会让你更容易发挥。",
    X: "你既需要某种收口，也能带着不确定往前走。"
  }
};

export function getZodiacLabel(sign: ZodiacSign): string {
  return zodiacLabelMap[sign] ?? sign;
}

export function getQuestionSectionLabel(section: QuestionSection): string {
  return sectionLabelMap[section] ?? section;
}

export function getTestNameLabel(testSlug: TestSlug, fallback?: string): string {
  return testNameMap[testSlug] ?? fallback ?? testSlug;
}

export function getMbtiAxisLabel(axis: MbtiAxis): string {
  return mbtiAxisLabelMap[axis] ?? axis;
}

export function getMbtiStrengthLabel(strength: MbtiStrength): string {
  return mbtiStrengthLabelMap[strength] ?? strength;
}

export function getMbtiAxisInsight(axisScore: MbtiAxisScore): string {
  return mbtiAxisInsightMap[axisScore.axis]?.[axisScore.displayLetter] ?? "";
}
