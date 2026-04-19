export type TestSlug = string;
export type MbtiAxis = "EI" | "NS" | "TF" | "JP";
export type QuestionSection = "mbti" | "birth" | "zodiac" | "tarot" | "bazi" | "astro";
export type MbtiStrength = "balanced" | "leaning" | "clear" | "strong";
export type MbtiQuestionPolarity = "direct" | "reverse";
export type MbtiScoreSide = "E" | "I" | "N" | "S" | "T" | "F" | "J" | "P" | "none";
export type ZodiacSign =
  | "Unknown"
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Aquarius"
  | "Pisces";

export type Axis = string;

export interface MbtiOptionScore {
  side: MbtiScoreSide;
  weight: number;
}

export interface QuestionOption {
  id: string;
  label: string;
  weight: Partial<Record<Axis, number>>;
  letter?: string;
  text?: string;
  score?: MbtiOptionScore;
}

export type QuestionType = "mcq" | "likert" | "date" | "time" | "location";

export interface McqQuestion {
  id: string;
  section: QuestionSection;
  type: "mcq";
  text: string;
  active: boolean;
  dimension: MbtiAxis | "buffer" | string;
  axis?: MbtiAxis;
  polarity?: MbtiQuestionPolarity;
  presentation?: "choice";
  tag?: string;
  stem?: string;
  options: QuestionOption[];
}

export interface LikertQuestion {
  id: string;
  section: "mbti";
  type: "likert";
  text: string;
  active: boolean;
  axis: MbtiAxis;
  polarity: MbtiQuestionPolarity;
  presentation: "likert";
  leftLabel: string;
  rightLabel: string;
  neutralLabel?: string;
}

export interface DateQuestion {
  id: string;
  section: Extract<QuestionSection, "birth" | "zodiac" | "bazi" | "astro">;
  type: "date";
  text: string;
  active: boolean;
}

export interface TimeQuestion {
  id: string;
  section: Extract<QuestionSection, "birth" | "bazi" | "astro">;
  type: "time";
  text: string;
  active: boolean;
}

export interface LocationQuestion {
  id: string;
  section: Extract<QuestionSection, "birth">;
  type: "location";
  text: string;
  active: boolean;
  placeholder?: string;
}

export type Question = McqQuestion | LikertQuestion | DateQuestion | TimeQuestion | LocationQuestion;

export interface TestMeta {
  id: string;
  slug: TestSlug;
  name: string;
  description: string;
  version: string;
  tags: string[];
  questionIds: string[];
  defaultABVariant: "A" | "B";
  estimateMinutes: number;
  active: boolean;
}

export interface MbtiProfile {
  title: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  teamStyle: string;
  relationStyle: string;
}

export interface ZodiacProfile {
  title: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  vibe: string;
}

export interface TarotProfile {
  title: string;
  cardName: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  guidance: string;
}

export interface BaziProfile {
  title: string;
  element: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  energy: string;
}

export interface AstroProfile {
  title: string;
  houseName: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  growthTip: string;
}

export interface ComboRule {
  id: string;
  condition: string;
  title: string;
  communication: string;
  emotionTrigger: string;
  relationship: string;
  deepTalk: string;
}

export interface ComboRuleSet {
  variant: "A" | "B";
  rules: ComboRule[];
}

export interface EvalConfig {
  version: number;
  tests: TestMeta[];
  questions: Question[];
  mbtiProfiles: Record<string, MbtiProfile>;
  zodiacProfiles: Record<ZodiacSign, ZodiacProfile>;
  tarotProfiles?: Record<string, TarotProfile>;
  baziProfiles?: Record<string, BaziProfile>;
  astroProfiles?: Record<string, AstroProfile>;
  comboRules: Record<"A" | "B", ComboRuleSet["rules"]>;
  disclaimer: string;
  abAllocation: Record<TestSlug, { A: number; B: number }>;
}

export interface AnswerMap {
  [questionId: string]: string;
}

export interface MbtiVector {
  EI: number;
  NS: number;
  TF: number;
  JP: number;
}

export interface MbtiAxisScore {
  axis: MbtiAxis;
  leftLetter: string;
  rightLetter: string;
  typeLetter: string;
  displayLetter: string;
  rawScore: number;
  scenarioScore: number;
  maxAbsScore: number;
  percentLeft: number;
  percentRight: number;
  strengthPercent: number;
  strength: MbtiStrength;
}

export type MbtiAxisScores = Record<MbtiAxis, MbtiAxisScore>;

export interface MbtiAnalysis {
  code: string;
  displayCode: string;
  vector: MbtiVector;
  axisScores: MbtiAxisScores;
  stability: number;
}

export interface MbtiNarrative {
  axis: MbtiAxis;
  label: string;
  activeLetter: string;
  strengthPercent: number;
  summary: string;
  representativeChoice?: string;
  balancedNote?: string;
}

export interface MbtiKeyChoice {
  questionId: string;
  tag: string;
  stem: string;
  choiceLetter: string;
  choiceText: string;
  side: MbtiScoreSide;
  weight: number;
  interpretation: string;
}

export interface MbtiHonesty {
  coefficient: number;
  moralityChoiceCount: number;
  message?: string;
}

export interface MbtiReport {
  displayCode: string;
  subtitle: string;
  narratives: MbtiNarrative[];
  keyChoices: MbtiKeyChoice[];
  honesty: MbtiHonesty;
  skipCount: number;
  precisionNote?: string;
}

export interface CareerProfile {
  title: string;
  summary: string;
  suitedRoles: string[];
  workStyle: string;
  nextStep: string;
}

export interface PersonalityInference {
  title: string;
  summary: string;
  coreDrive: string;
  stressSignal: string;
  relationshipAdvice: string;
}

export interface BirthPlace {
  id: string;
  name: string;
  country: string;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  admin4?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  featureCode?: string;
  population?: number;
}

export type TarotOrientation = "upright" | "reversed";
export type TarotPosition = "current" | "challenge" | "guidance";

export interface TarotCardDraw {
  key: string;
  name: string;
  orientation: TarotOrientation;
  position: TarotPosition;
  positionLabel: string;
  orientationLabel: string;
  headline: string;
  interpretation: string;
  keywords: string[];
}

export interface TarotSpread {
  version: number;
  cards: TarotCardDraw[];
  summary: string;
  guidance: string;
}

export interface ZodiacSnapshot {
  sign: ZodiacSign;
  label: string;
  title: string;
  coreVibe: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  relationStyle: string;
  workStyle: string;
}

export interface BaziSnapshot {
  pillars: {
    year: string;
    month: string;
    day: string;
    hour: string;
  };
  dayMaster: string;
  dayMasterLabel: string;
  dayMasterElement: string;
  dominantElement: string;
  weakestElement: string;
  tenGodFocus: string;
  summary: string;
  strengths: string[];
  blindSpots: string[];
  relationHint: string;
  workHint: string;
  note?: string;
}

export interface AstroPlanetPlacement {
  key: string;
  label: string;
  sign: string;
  house: number;
  retrograde: boolean;
}

export interface AstroSnapshot {
  houseSystem: string;
  isFallback: boolean;
  sunSign: string;
  moonSign: string;
  risingSign: string;
  midheavenSign: string;
  dominantHouses: string[];
  dominantSigns: string[];
  planets: AstroPlanetPlacement[];
  summary: string;
  coreDrive: string;
  relationshipPattern: string;
  workStyle: string;
  growthTip: string;
  note?: string;
}

export interface LightSummary {
  title: string;
  personalityThread: string;
  workStyle: string;
  relationshipThread: string;
  note: string;
}

export interface EvalResult {
  mbtiCode: string;
  mbtiReport?: MbtiReport;
  mbtiAxisScores?: MbtiAxisScores;
  mbtiStability?: number;
  zodiac: ZodiacSign;
  mbtiProfile: MbtiProfile;
  zodiacProfile: ZodiacProfile;
  tarotProfile?: TarotProfile;
  baziProfile?: BaziProfile;
  astroProfile?: AstroProfile;
  careerProfile?: CareerProfile;
  personalityInference?: PersonalityInference;
  comboProfile: ComboRule;
  resultId: string;
  shareCode: string;
}

export interface EvaluateInput {
  testSlug: string;
  sessionId?: string;
  answers: AnswerMap;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: BirthPlace;
  tarotSpread?: TarotSpread;
  abVariant?: "A" | "B";
  source?: string;
  referrer?: string;
}

export interface SessionRecord {
  sessionId: string;
  testSlug: string;
  createdAt: string;
  startedAt: string;
  lastSeenAt: string;
  source?: string;
  referrer?: string;
  abVariant: "A" | "B";
  complete: boolean;
  resultCode?: string;
  tarotSpread?: TarotSpread;
  durationMs?: number;
  answeredCount: number;
  totalCount: number;
}

export interface StoredResult {
  shareCode: string;
  testSlug: string;
  createdAt: string;
  sessionId: string;
  abVariant: "A" | "B";
  input: {
    answers: AnswerMap;
    birthDate?: string;
    birthTime?: string;
    birthTimeEstimated?: boolean;
    birthPlaceId?: string;
  };
  response: {
    mbtiCode: string;
    mbtiReport?: MbtiReport;
    mbtiAxisScores?: MbtiAxisScores;
    mbtiStability?: number;
    zodiac: ZodiacSign;
    tarotKey?: string;
    baziKey?: string;
    astroKey?: string;
    tarotSpread?: TarotSpread;
    zodiacSnapshot?: ZodiacSnapshot;
    baziSnapshot?: BaziSnapshot;
    astroSnapshot?: AstroSnapshot;
    lightSummary?: LightSummary;
    birthTimeEstimated?: boolean;
    resultId: string;
    comboTitle: string;
    fingerprint: string;
  };
}
