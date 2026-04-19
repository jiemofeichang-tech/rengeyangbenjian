import { NextResponse } from "next/server";
import { buildBirthReadings, buildLightSummary } from "@/lib/birth-readings";
import { getConfigOrFail } from "@/lib/config-store";
import {
  buildMbtiAnalysis,
  getAstroKey,
  getBaziKey,
  getTarotKey,
  getZodiacSign
} from "@/lib/engine";
import { buildMbtiDocReport, getMbtiDocConvenienceFields, isMbtiDocTestSlug } from "@/lib/mbti-doc";
import { hydrateStoredResult } from "@/lib/result-builder";
import type { EvaluateInput, Question, StoredResult, ZodiacSign } from "@/lib/schema";
import { getResultByFingerprint, getSession, saveResult, saveSession } from "@/lib/storage";
import { isValidTarotSpread } from "@/lib/tarot";
import { makeId, makeResultFingerprint, nowIso } from "@/lib/utils";

function normalizeAnswers(answers: Record<string, string>) {
  return Object.entries(answers)
    .sort(([left], [right]) => left.localeCompare(right))
    .reduce<Record<string, string>>((acc, [key, value]) => {
      acc[key] = value;
      return acc;
    }, {});
}

function sanitizeAnswersForStorage(questions: Question[], answers: Record<string, string>) {
  const sensitiveIds = new Set(
    questions
      .filter((question) => question.type === "date" || question.type === "time" || question.type === "location")
      .map((question) => question.id)
  );

  return Object.entries(answers).reduce<Record<string, string>>((acc, [key, value]) => {
    if (!sensitiveIds.has(key)) {
      acc[key] = value;
    }
    return acc;
  }, {});
}

function isMissingAnswer(question: Question, answers: Record<string, string>) {
  if (question.type === "mcq") {
    const selected = answers[question.id];
    return !selected || !question.options.some((item) => item.id === selected);
  }

  if (question.type === "likert") {
    const selected = answers[question.id];
    return !selected || !["1", "2", "3", "4", "5", "6", "7"].includes(selected);
  }

  if (question.type === "time") {
    return false;
  }

  return !Boolean(answers[question.id]);
}

function hasInvalidProvidedAnswer(question: Question, answers: Record<string, string>) {
  if (!(question.id in answers)) {
    return false;
  }

  return isMissingAnswer(question, answers);
}

function buildLegacyResponse(config: Awaited<ReturnType<typeof getConfigOrFail>>, stored: StoredResult) {
  const hydrated = hydrateStoredResult(config, stored);
  if (!hydrated || hydrated.mode !== "legacy") {
    return null;
  }

  return {
    mode: hydrated.mode,
    mbtiCode: stored.response.mbtiCode,
    mbtiAxisScores: hydrated.mbtiAxisScores,
    mbtiStability: stored.response.mbtiStability,
    mbtiReport: hydrated.mbtiReport,
    zodiac: stored.response.zodiac,
    mbtiProfile: hydrated.mbtiProfile,
    zodiacProfile: hydrated.zodiacProfile,
    tarotProfile: hydrated.tarotProfile,
    baziProfile: hydrated.baziProfile,
    astroProfile: hydrated.astroProfile,
    careerProfile: hydrated.careerProfile,
    personalityInference: hydrated.personalityInference,
    comboProfile: hydrated.comboProfile,
    resultId: stored.response.resultId,
    shareCode: stored.shareCode,
    disclaimer: config.disclaimer,
    abVariant: stored.abVariant,
    ...(hydrated.mbtiReport ? getMbtiDocConvenienceFields(hydrated.mbtiReport) : {})
  };
}

function answeredCountForQuestions(questions: Question[], answers: Record<string, string>) {
  return questions.filter((question) => {
    if (question.type === "time") {
      return true;
    }
    return Boolean(answers[question.id]);
  }).length;
}

async function finishSession(sessionId: string | undefined, resultCode: string, answeredCount: number) {
  if (!sessionId) {
    return;
  }

  const session = await getSession(sessionId);
  if (!session) {
    return;
  }

  await saveSession({
    ...session,
    lastSeenAt: nowIso(),
    complete: true,
    resultCode,
    durationMs: Date.now() - Date.parse(session.startedAt),
    answeredCount
  });
}

async function evaluateBirthDriven(
  config: Awaited<ReturnType<typeof getConfigOrFail>>,
  test: NonNullable<Awaited<ReturnType<typeof getConfigOrFail>>["tests"][number]>,
  questions: Question[],
  body: EvaluateInput,
  sessionId: string | undefined,
  variant: "A" | "B"
) {
  const normalizedAnswers = normalizeAnswers(body.answers);
  const invalidAnswerKeys = questions
    .filter((question) => question.section === "mbti")
    .filter((question) => hasInvalidProvidedAnswer(question, normalizedAnswers))
    .map((question) => question.id);

  if (invalidAnswerKeys.length > 0) {
    return NextResponse.json({ error: "MBTI 题目存在无效选项，请检查后重试。" }, { status: 400 });
  }

  if (!body.birthDate) {
    return NextResponse.json({ error: "缺少出生日期" }, { status: 400 });
  }

  if (!body.birthPlace) {
    return NextResponse.json({ error: "缺少出生地" }, { status: 400 });
  }

  if (!isValidTarotSpread(body.tarotSpread)) {
    return NextResponse.json({ error: "缺少有效的塔罗牌阵" }, { status: 400 });
  }

  const mbtiAnalysis = buildMbtiAnalysis(
    {
      ...config,
      questions: questions.filter((question) => question.section === "mbti")
    },
    normalizedAnswers
  );
  const mbtiCode = mbtiAnalysis.code;
  const mbtiReport = buildMbtiDocReport(config, normalizedAnswers, mbtiAnalysis);
  const mbtiProfile = config.mbtiProfiles[mbtiCode];
  if (!mbtiProfile) {
    return NextResponse.json({ error: "MBTI 结果配置缺失" }, { status: 500 });
  }

  let birthReadings;
  try {
    birthReadings = buildBirthReadings(config, body.birthDate, body.birthTime, body.birthPlace);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Invalid birthDate") {
      return NextResponse.json({ error: "出生日期格式无效" }, { status: 400 });
    }
    if (message === "Invalid birthTime") {
      return NextResponse.json({ error: "出生时间格式无效" }, { status: 400 });
    }
    return NextResponse.json({ error: "出生信息解析失败，请检查后重试。" }, { status: 500 });
  }

  const lightSummary = buildLightSummary({
    mbtiCode,
    mbtiProfile,
    zodiacSnapshot: birthReadings.zodiacSnapshot,
    baziSnapshot: birthReadings.baziSnapshot,
    astroSnapshot: birthReadings.astroSnapshot,
    tarotSpread: body.tarotSpread
  });

  const fingerprint = makeResultFingerprint({
    testSlug: test.slug,
    variant,
    answers: normalizedAnswers,
    birthDate: body.birthDate,
    birthTime: birthReadings.birthTimeUsed,
    birthPlace: {
      id: body.birthPlace.id,
      latitude: body.birthPlace.latitude,
      longitude: body.birthPlace.longitude,
      timezone: body.birthPlace.timezone
    },
    tarotSpread: body.tarotSpread.cards.map((card) => ({
      key: card.key,
      orientation: card.orientation,
      position: card.position
    }))
  });

  const existed = await getResultByFingerprint(fingerprint);
  if (existed) {
    return NextResponse.json({
      mode: "birth-driven",
      shareCode: existed.shareCode,
      resultId: existed.response.resultId,
      mbtiCode: existed.response.mbtiCode,
      mbtiAxisScores: hydrateStoredResult(config, existed)?.mbtiAxisScores ?? existed.response.mbtiAxisScores,
      mbtiStability: existed.response.mbtiStability,
      mbtiReport: existed.response.mbtiReport,
      zodiac: existed.response.zodiac,
      disclaimer: config.disclaimer,
      abVariant: existed.abVariant,
      mbtiProfile,
      zodiacSnapshot: existed.response.zodiacSnapshot,
      baziSnapshot: existed.response.baziSnapshot,
      astroSnapshot: existed.response.astroSnapshot,
      tarotSpread: existed.response.tarotSpread,
      lightSummary: existed.response.lightSummary,
      birthTimeEstimated: existed.response.birthTimeEstimated ?? false,
      ...(existed.response.mbtiReport ? getMbtiDocConvenienceFields(existed.response.mbtiReport) : {})
    });
  }

  const shareCode = makeId("res");
  const now = nowIso();
  const stored: StoredResult = {
    shareCode,
    testSlug: test.slug,
    createdAt: now,
    sessionId: sessionId ?? "anonymous",
    abVariant: variant,
    input: {
      answers: sanitizeAnswersForStorage(questions, normalizedAnswers),
      birthTimeEstimated: birthReadings.birthTimeEstimated,
      birthPlaceId: body.birthPlace.id
    },
    response: {
      mbtiCode,
      mbtiReport,
      mbtiAxisScores: mbtiAnalysis.axisScores,
      mbtiStability: mbtiAnalysis.stability,
      zodiac: birthReadings.zodiacSnapshot.sign,
      tarotSpread: body.tarotSpread,
      zodiacSnapshot: birthReadings.zodiacSnapshot,
      baziSnapshot: birthReadings.baziSnapshot,
      astroSnapshot: birthReadings.astroSnapshot,
      lightSummary,
      birthTimeEstimated: birthReadings.birthTimeEstimated,
      resultId: `${variant}-${mbtiCode}-${birthReadings.zodiacSnapshot.sign}-${shareCode}`,
      comboTitle: lightSummary.title,
      fingerprint
    }
  };

  await saveResult(stored);
  await finishSession(sessionId, shareCode, answeredCountForQuestions(questions, normalizedAnswers));

  return NextResponse.json({
    mode: "birth-driven",
    shareCode,
    resultId: stored.response.resultId,
    mbtiCode,
    mbtiReport,
    mbtiAxisScores: mbtiAnalysis.axisScores,
    mbtiStability: mbtiAnalysis.stability,
    zodiac: birthReadings.zodiacSnapshot.sign,
    disclaimer: config.disclaimer,
    abVariant: variant,
    mbtiProfile,
    zodiacSnapshot: birthReadings.zodiacSnapshot,
    baziSnapshot: birthReadings.baziSnapshot,
    astroSnapshot: birthReadings.astroSnapshot,
    tarotSpread: body.tarotSpread,
    lightSummary,
    birthTimeEstimated: birthReadings.birthTimeEstimated,
    ...getMbtiDocConvenienceFields(mbtiReport)
  });
}

async function evaluateLegacy(
  config: Awaited<ReturnType<typeof getConfigOrFail>>,
  test: NonNullable<Awaited<ReturnType<typeof getConfigOrFail>>["tests"][number]>,
  questions: Question[],
  body: EvaluateInput,
  sessionId: string | undefined,
  variant: "A" | "B"
) {
  const normalizedAnswers = normalizeAnswers(body.answers);
  const birthDate = body.birthDate ?? normalizedAnswers.zodiac_date;
  const birthTime = body.birthTime ?? normalizedAnswers.birth_time;
  const hasDateQuestion = questions.some((question) => question.type === "date");
  const hasTimeQuestion = questions.some((question) => question.type === "time");
  const hasMbtiQuestions = questions.some((question) => question.section === "mbti");
  const hasTarotQuestions = questions.some((question) => question.section === "tarot");
  const hasBaziQuestions = questions.some((question) => question.section === "bazi");
  const hasAstroQuestions = questions.some((question) => question.section === "astro");

  const invalidAnswerKeys = questions
    .filter((question) => {
      if (isMbtiDocTestSlug(test.slug) && question.section === "mbti") {
        return hasInvalidProvidedAnswer(question, normalizedAnswers);
      }
      return isMissingAnswer(question, normalizedAnswers);
    })
    .map((question) => question.id);

  if (hasDateQuestion && !birthDate) {
    return NextResponse.json({ error: "缺少出生日期" }, { status: 400 });
  }

  if (invalidAnswerKeys.length > 0) {
    return NextResponse.json(
      { error: "部分题目缺失或选项无效，请完整作答后再提交。" },
      { status: 400 }
    );
  }

  let zodiac: ZodiacSign = "Unknown";
  if (hasDateQuestion) {
    try {
      zodiac = getZodiacSign(birthDate || "");
    } catch {
      return NextResponse.json({ error: "出生日期格式无效" }, { status: 400 });
    }
  }

  const mbtiAnalysis = hasMbtiQuestions
    ? buildMbtiAnalysis(
        {
          ...config,
          questions
        },
        normalizedAnswers
      )
    : null;
  const mbtiCode = mbtiAnalysis?.code ?? "N/A";
  const mbtiReport =
    hasMbtiQuestions && mbtiAnalysis && isMbtiDocTestSlug(test.slug)
      ? buildMbtiDocReport(config, normalizedAnswers, mbtiAnalysis)
      : undefined;

  let tarotKey: string | undefined;
  let baziKey: string | undefined;
  let astroKey: string | undefined;

  try {
    tarotKey = hasTarotQuestions ? getTarotKey({ ...config, questions }, normalizedAnswers) : undefined;
    baziKey = hasBaziQuestions
      ? getBaziKey({ ...config, questions }, normalizedAnswers, birthDate, birthTime)
      : undefined;
    astroKey = hasAstroQuestions
      ? getAstroKey({ ...config, questions }, normalizedAnswers, zodiac, birthTime)
      : undefined;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Invalid birthTime") {
      return NextResponse.json({ error: "出生时间格式无效" }, { status: 400 });
    }
    if (message === "Invalid birthDate") {
      return NextResponse.json({ error: "出生日期格式无效" }, { status: 400 });
    }
    throw error;
  }

  const fingerprint = makeResultFingerprint({
    testSlug: test.slug,
    variant,
    answers: normalizedAnswers,
    birthDate: hasDateQuestion ? birthDate : "unknown",
    birthTime: hasTimeQuestion ? birthTime : "unknown"
  });

  const existed = await getResultByFingerprint(fingerprint);
  if (existed) {
    const response = buildLegacyResponse(config, existed);
    if (!response) {
      return NextResponse.json({ error: "结果配置缺失，请检查配置。" }, { status: 500 });
    }
    return NextResponse.json(response);
  }

  const shareCode = makeId("res");
  const now = nowIso();
  const stored: StoredResult = {
    shareCode,
    testSlug: test.slug,
    createdAt: now,
    sessionId: sessionId ?? "anonymous",
    abVariant: variant,
    input: {
      answers: sanitizeAnswersForStorage(questions, normalizedAnswers)
    },
    response: {
      mbtiCode,
      mbtiReport,
      mbtiAxisScores: mbtiAnalysis?.axisScores,
      mbtiStability: mbtiAnalysis?.stability,
      zodiac,
      tarotKey,
      baziKey,
      astroKey,
      resultId: `${variant}-${mbtiCode}-${zodiac}-${shareCode}`,
      comboTitle: "",
      fingerprint
    }
  };

  const response = buildLegacyResponse(config, stored);
  if (!response) {
    return NextResponse.json({ error: "结果配置缺失，请检查配置。" }, { status: 500 });
  }

  stored.response.comboTitle = response.comboProfile.title;
  await saveResult(stored);
  await finishSession(sessionId, shareCode, answeredCountForQuestions(questions, normalizedAnswers));

  return NextResponse.json({
    ...response,
    ...(mbtiReport ? getMbtiDocConvenienceFields(mbtiReport) : {})
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as EvaluateInput | null;
  if (!body || !body.testSlug) {
    return NextResponse.json({ error: "缺少 testSlug" }, { status: 400 });
  }

  const config = await getConfigOrFail();
  const test = config.tests.find((item) => item.slug === body.testSlug && item.active);
  if (!test) {
    return NextResponse.json({ error: "测试不存在" }, { status: 404 });
  }

  if (!body.answers || Object.keys(body.answers).length === 0) {
    return NextResponse.json({ error: "未提交答题结果" }, { status: 400 });
  }

  const configuredQuestions = test.questionIds
    .map((id) => config.questions.find((q) => q.id === id && q.active))
    .filter((item): item is Question => Boolean(item));

  const session = body.sessionId ? await getSession(body.sessionId) : undefined;
  if (body.sessionId && !session) {
    return NextResponse.json({ error: "无效的 sessionId" }, { status: 404 });
  }

  if (session && session.testSlug !== test.slug) {
    return NextResponse.json({ error: "当前会话与测试不匹配" }, { status: 409 });
  }

  const variant = body.abVariant ?? session?.abVariant ?? test.defaultABVariant;

  if (test.slug === "quick-star-mbti") {
    return evaluateBirthDriven(config, test, configuredQuestions, body, session?.sessionId, variant);
  }

  return evaluateLegacy(config, test, configuredQuestions, body, session?.sessionId, variant);
}
