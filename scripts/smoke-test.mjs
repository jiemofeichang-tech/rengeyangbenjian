#!/usr/bin/env node

const BASE_URL = process.env.SMOKE_BASE_URL || "http://localhost:3210";

async function request(path, init) {
  const url = `${BASE_URL}${path}`;
  try {
    const response = await fetch(url, init);
    const text = await response.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: response.status, body, url };
  } catch (error) {
    return {
      status: 0,
      body: null,
      url,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

function log(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} | ${name}${detail ? ` | ${detail}` : ""}`);
}

function addReport(report, name, ok, detail = "") {
  report.push({ name, ok, detail });
  log(name, ok, detail);
}

function buildMbtiAnswers(questions) {
  const answers = {};
  for (const question of questions) {
    if (question.section === "mbti" && question.type === "mcq") {
      answers[question.id] = question.options[0]?.id;
    }
  }
  return answers;
}

function buildNeutralMbtiAnswers(questions) {
  const answers = {};
  const byDimension = new Map();

  for (const question of questions) {
    if (question.section !== "mbti" || question.type !== "mcq" || question.dimension === "buffer") {
      continue;
    }

    const list = byDimension.get(question.dimension) || [];
    list.push(question);
    byDimension.set(question.dimension, list);
  }

  for (const [dimension, dimensionQuestions] of byDimension.entries()) {
    let best = null;

    const recurse = (index, total, picked) => {
      if (index >= dimensionQuestions.length) {
        const pickedCount = Object.keys(picked).length;
        if (
          !best ||
          Math.abs(total) < Math.abs(best.total) ||
          (Math.abs(total) === Math.abs(best.total) && pickedCount > Object.keys(best.picked).length)
        ) {
          best = { total, picked: { ...picked } };
        }
        return;
      }

      const question = dimensionQuestions[index];
      delete picked[question.id];
      recurse(index + 1, total, picked);

      for (const option of question.options) {
        const side = option.score?.side;
        const weight = Number(option.score?.weight ?? 0);
        let delta = 0;

        if (dimension === "EI") {
          delta = side === "E" ? weight : side === "I" ? -weight : 0;
        } else if (dimension === "NS") {
          delta = side === "N" ? weight : side === "S" ? -weight : 0;
        } else if (dimension === "TF") {
          delta = side === "T" ? weight : side === "F" ? -weight : 0;
        } else if (dimension === "JP") {
          delta = side === "J" ? weight : side === "P" ? -weight : 0;
        }

        picked[question.id] = option.id;
        recurse(index + 1, total + delta, picked);
      }

      delete picked[dimensionQuestions[index].id];
    };

    recurse(0, 0, {});
    Object.assign(answers, best?.picked ?? {});
  }

  return answers;
}

function buildSparseMbtiAnswers(questions, count = 4) {
  return questions
    .filter((question) => question.section === "mbti" && question.type === "mcq" && question.dimension !== "buffer")
    .slice(0, count)
    .reduce((answers, question) => {
      answers[question.id] = question.options[0]?.id;
      return answers;
    }, {});
}

function buildLegacyAnswers(questionIds, birthDate, birthTime = "09:30") {
  const answers = {};
  for (const qid of questionIds) {
    if (qid === "zodiac_date") {
      answers[qid] = birthDate;
    } else if (qid === "birth_time") {
      answers[qid] = birthTime;
    } else {
      answers[qid] = "a";
    }
  }
  return answers;
}

function tarotFingerprint(spread) {
  return spread.cards.map((card) => `${card.position}:${card.key}:${card.orientation}`).join("|");
}

async function run() {
  const report = [];
  let fullShareCode = null;
  let quickMbtiShareCode = null;

  const quickStarRes = await request("/api/test/quick-star-mbti");
  if (quickStarRes.error) {
    addReport(report, "GET /api/test/quick-star-mbti", false, quickStarRes.error);
    process.exit(1);
  }
  addReport(report, "GET /api/test/quick-star-mbti", quickStarRes.status === 200, `status=${quickStarRes.status}`);
  if (quickStarRes.status !== 200) {
    process.exit(1);
  }

  const quickStarQuestionIds = Array.isArray(quickStarRes.body?.test?.questionIds)
    ? quickStarRes.body.test.questionIds
    : [];
  const quickStarQuestions = Array.isArray(quickStarRes.body?.questions) ? quickStarRes.body.questions : [];
  addReport(
    report,
    "quick-star-mbti question set trimmed to MBTI + birth info",
    !quickStarQuestionIds.some((id) => id.startsWith("zodiac_") && id !== "zodiac_date") &&
      !quickStarQuestionIds.some((id) => id.startsWith("bazi_")) &&
      !quickStarQuestionIds.some((id) => id.startsWith("astro_")) &&
      !quickStarQuestionIds.some((id) => id.startsWith("tarot_")),
    `count=${quickStarQuestionIds.length}`
  );
  addReport(
    report,
    "quick-star-mbti now uses 28 MBTI questions plus birth info",
    quickStarQuestionIds.length === 31 &&
      quickStarQuestions.filter((question) => question.section === "mbti").length === 28,
    `count=${quickStarQuestionIds.length}`
  );
  addReport(
    report,
    "quick-star-mbti MBTI questions are all mcq",
    quickStarQuestions.filter((question) => question.section === "mbti").every((question) => question.type === "mcq"),
    `types=${Array.from(new Set(quickStarQuestions.map((question) => question.type))).join(",")}`
  );
  addReport(
    report,
    "quick-star-mbti question order matches doc",
    JSON.stringify(quickStarQuestionIds.slice(0, 28)) ===
      JSON.stringify(["Q25","Q1","Q7","Q13","Q19","Q26","Q8","Q14","Q2","Q20","Q9","Q27","Q15","Q3","Q21","Q10","Q16","Q4","Q28","Q22","Q11","Q5","Q17","Q23","Q12","Q6","Q18","Q24"]),
    `first=${quickStarQuestionIds[0]} last=${quickStarQuestionIds[27]}`
  );
  addReport(
    report,
    "Q28 keeps five options",
    quickStarQuestions.find((question) => question.id === "Q28")?.options?.length === 5,
    `count=${quickStarQuestions.find((question) => question.id === "Q28")?.options?.length ?? 0}`
  );

  const quickZodiacRes = await request("/api/test/quick-zodiac");
  addReport(report, "GET /api/test/quick-zodiac", quickZodiacRes.status === 200, `status=${quickZodiacRes.status}`);
  if (quickZodiacRes.status !== 200) {
    process.exit(1);
  }
  const quickZodiacQuestionIds = Array.isArray(quickZodiacRes.body?.test?.questionIds)
    ? quickZodiacRes.body.test.questionIds
    : [];

  const quickMbtiRes = await request("/api/test/quick-mbti");
  addReport(report, "GET /api/test/quick-mbti", quickMbtiRes.status === 200, `status=${quickMbtiRes.status}`);
  if (quickMbtiRes.status !== 200) {
    process.exit(1);
  }
  const quickMbtiQuestionIds = Array.isArray(quickMbtiRes.body?.test?.questionIds)
    ? quickMbtiRes.body.test.questionIds
    : [];
  const quickMbtiQuestions = Array.isArray(quickMbtiRes.body?.questions) ? quickMbtiRes.body.questions : [];
  addReport(
    report,
    "quick-mbti now exposes 28 doc MBTI questions",
    quickMbtiQuestionIds.length === 28 &&
      quickMbtiQuestions.filter((question) => question.section === "mbti").length === 28,
    `count=${quickMbtiQuestionIds.length}`
  );

  const sessionRes = await request("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ testSlug: "quick-star-mbti", source: "smoke-suite" })
  });
  addReport(
    report,
    "POST /api/session quick-star-mbti",
    sessionRes.status === 200 && typeof sessionRes.body?.sessionId === "string",
    `status=${sessionRes.status}`
  );
  const sessionId = sessionRes.body?.sessionId;

  const quickMbtiSessionRes = await request("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ testSlug: "quick-mbti", source: "smoke-suite" })
  });
  addReport(
    report,
    "POST /api/session quick-mbti",
    quickMbtiSessionRes.status === 200 && typeof quickMbtiSessionRes.body?.sessionId === "string",
    `status=${quickMbtiSessionRes.status}`
  );
  const quickMbtiSessionId = quickMbtiSessionRes.body?.sessionId;

  const zodiacSessionRes = await request("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ testSlug: "quick-zodiac", source: "smoke-suite" })
  });
  addReport(
    report,
    "POST /api/session quick-zodiac",
    zodiacSessionRes.status === 200 && typeof zodiacSessionRes.body?.sessionId === "string",
    `status=${zodiacSessionRes.status}`
  );
  const zodiacSessionId = zodiacSessionRes.body?.sessionId;

  const locationRes = await request("/api/location/search?q=Shanghai");
  addReport(
    report,
    "GET /api/location/search with candidates",
    locationRes.status === 200 && Array.isArray(locationRes.body?.results) && locationRes.body.results.length > 0,
    `status=${locationRes.status}`
  );
  if (locationRes.status !== 200 || !Array.isArray(locationRes.body?.results) || locationRes.body.results.length === 0) {
    process.exit(1);
  }
  const shanghai = locationRes.body.results[0];

  const missingLocationRes = await request("/api/location/search?q=zzzzzzzzzz");
  addReport(
    report,
    "GET /api/location/search empty result",
    missingLocationRes.status === 200 && Array.isArray(missingLocationRes.body?.results),
    `status=${missingLocationRes.status}`
  );

  const beijingSearchRes = await request("/api/location/search?q=北京");
  addReport(
    report,
    "GET /api/location/search prioritizes Beijing municipality",
    beijingSearchRes.status === 200 &&
      Array.isArray(beijingSearchRes.body?.results) &&
      beijingSearchRes.body.results[0]?.latitude > 39 &&
      beijingSearchRes.body.results[0]?.longitude > 116,
    `top=${beijingSearchRes.body?.results?.[0]?.name ?? "missing"}`
  );

  const birthPreviewRes = await request("/api/birth-preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      birthDate: "1990-02-01",
      birthPlace: shanghai
    })
  });
  addReport(
    report,
    "POST /api/birth-preview",
    birthPreviewRes.status === 200 && !!birthPreviewRes.body?.zodiacSnapshot?.label && !!birthPreviewRes.body?.baziSnapshot?.dayMasterLabel && !!birthPreviewRes.body?.astroSnapshot?.sunSign,
    `status=${birthPreviewRes.status}`
  );
  addReport(
    report,
    "birth-preview defaults missing birthTime to 12:00",
    birthPreviewRes.body?.birthTimeUsed === "12:00" && birthPreviewRes.body?.birthTimeEstimated === true,
    `birthTimeUsed=${birthPreviewRes.body?.birthTimeUsed}`
  );

  const newYorkSearchRes = await request("/api/location/search?q=New%20York");
  addReport(
    report,
    "GET /api/location/search second city",
    newYorkSearchRes.status === 200 && Array.isArray(newYorkSearchRes.body?.results) && newYorkSearchRes.body.results.length > 0,
    `status=${newYorkSearchRes.status}`
  );
  const newYork = Array.isArray(newYorkSearchRes.body?.results) ? newYorkSearchRes.body.results[0] : null;
  if (newYork) {
    const secondPreviewRes = await request("/api/birth-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        birthDate: "1990-02-01",
        birthPlace: newYork
      })
    });
    addReport(
      report,
      "birth-preview changes with different birthPlace",
      secondPreviewRes.status === 200 &&
        JSON.stringify(secondPreviewRes.body?.astroSnapshot) !== JSON.stringify(birthPreviewRes.body?.astroSnapshot),
      `status=${secondPreviewRes.status}`
    );
  }

  const tarotDrawRes = await request("/api/tarot/draw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId })
  });
  addReport(
    report,
    "POST /api/tarot/draw",
    tarotDrawRes.status === 200 && Array.isArray(tarotDrawRes.body?.tarotSpread?.cards) && tarotDrawRes.body.tarotSpread.cards.length === 3,
    `status=${tarotDrawRes.status}`
  );
  const tarotSpread = tarotDrawRes.body?.tarotSpread;
  addReport(
    report,
    "tarot draw cards are unique",
    tarotSpread?.cards ? new Set(tarotSpread.cards.map((card) => card.key)).size === 3 : false,
    tarotSpread?.cards ? `unique=${new Set(tarotSpread.cards.map((card) => card.key)).size}` : "missing"
  );

  const tarotRepeatRes = await request("/api/tarot/draw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId })
  });
  addReport(
    report,
    "POST /api/tarot/draw stable within session",
    tarotRepeatRes.status === 200 &&
      tarotFingerprint(tarotRepeatRes.body?.tarotSpread) === tarotFingerprint(tarotSpread),
    `status=${tarotRepeatRes.status}`
  );

  const mbtiAnswers = buildMbtiAnswers(quickStarQuestions);
  const validBirthDrivenRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-star-mbti",
      sessionId,
      answers: mbtiAnswers,
      birthDate: "1990-02-01",
      birthPlace: shanghai,
      tarotSpread,
      source: "smoke-suite"
    })
  });
  addReport(
    report,
    "POST /api/evaluate quick-star birth-driven",
    validBirthDrivenRes.status === 200 && !!validBirthDrivenRes.body?.shareCode,
    `status=${validBirthDrivenRes.status}`
  );

  if (validBirthDrivenRes.status === 200) {
    fullShareCode = validBirthDrivenRes.body.shareCode;
    addReport(
      report,
      "birth-driven evaluate returns MBTI axis scores and doc report",
      !!validBirthDrivenRes.body?.mbtiAxisScores?.EI &&
        !!validBirthDrivenRes.body?.mbtiAxisScores?.NS &&
        typeof validBirthDrivenRes.body?.mbtiStability === "number" &&
        validBirthDrivenRes.body?.mbtiDisplayCode &&
        Array.isArray(validBirthDrivenRes.body?.mbtiNarratives),
      `display=${validBirthDrivenRes.body?.mbtiDisplayCode}`
    );
    addReport(
      report,
      "birth-driven evaluate returns honesty coefficient",
      validBirthDrivenRes.body?.mbtiHonesty?.coefficient === 0.7,
      `honesty=${validBirthDrivenRes.body?.mbtiHonesty?.coefficient}`
    );
    addReport(
      report,
      "birth-driven evaluate marks estimated birth time",
      validBirthDrivenRes.body?.birthTimeEstimated === true,
      `estimated=${validBirthDrivenRes.body?.birthTimeEstimated}`
    );

    const resultRes = await request(`/api/result/${fullShareCode}`);
    addReport(report, "GET /api/result/{shareCode}", resultRes.status === 200, `status=${resultRes.status}`);
    addReport(
      report,
      "api/result returns birth-driven payload",
      resultRes.body?.mode === "birth-driven" &&
        !!resultRes.body?.mbtiAxisScores?.EI &&
        !!resultRes.body?.mbtiAxisScores?.NS &&
        typeof resultRes.body?.mbtiStability === "number" &&
        !!resultRes.body?.mbtiReport?.displayCode &&
        !!resultRes.body?.zodiacSnapshot?.label &&
        !!resultRes.body?.baziSnapshot?.dayMasterLabel &&
        !!resultRes.body?.astroSnapshot?.sunSign &&
        Array.isArray(resultRes.body?.tarotSpread?.cards),
      `mode=${resultRes.body?.mode}`
    );

    const pageRes = await request(`/result/${fullShareCode}`);
    addReport(report, "GET /result/{shareCode} page", pageRes.status === 200, `status=${pageRes.status}`);

    const repeatRes = await request("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        testSlug: "quick-star-mbti",
        sessionId,
        answers: mbtiAnswers,
        birthDate: "1990-02-01",
        birthPlace: shanghai,
        tarotSpread,
        source: "smoke-suite"
      })
    });
    addReport(
      report,
      "POST /api/evaluate birth-driven idempotent",
      repeatRes.status === 200 && repeatRes.body?.shareCode === fullShareCode,
      `status=${repeatRes.status}`
    );
  }

  const quickMbtiEvalRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-mbti",
      sessionId: quickMbtiSessionId,
      answers: buildMbtiAnswers(quickMbtiQuestions),
      source: "smoke-suite"
    })
  });
  addReport(
    report,
    "POST /api/evaluate quick-mbti without birthDate",
    quickMbtiEvalRes.status === 200 && !!quickMbtiEvalRes.body?.shareCode,
    `status=${quickMbtiEvalRes.status}`
  );
  if (quickMbtiEvalRes.status === 200) {
    quickMbtiShareCode = quickMbtiEvalRes.body.shareCode;
    addReport(
      report,
      "quick-mbti evaluate returns doc MBTI report",
      !!quickMbtiEvalRes.body?.mbtiAxisScores?.EI &&
        !!quickMbtiEvalRes.body?.mbtiAxisScores?.NS &&
        !!quickMbtiEvalRes.body?.mbtiDisplayCode &&
        Array.isArray(quickMbtiEvalRes.body?.mbtiKeyChoices),
      `display=${quickMbtiEvalRes.body?.mbtiDisplayCode}`
    );
    const quickMbtiResultRes = await request(`/api/result/${quickMbtiShareCode}`);
    addReport(
      report,
      "api/result returns legacy payload",
      quickMbtiResultRes.status === 200 &&
        quickMbtiResultRes.body?.mode === "legacy" &&
        !!quickMbtiResultRes.body?.mbtiAxisScores?.EI &&
        !!quickMbtiResultRes.body?.mbtiAxisScores?.NS &&
        !!quickMbtiResultRes.body?.mbtiReport?.displayCode,
      `mode=${quickMbtiResultRes.body?.mode}`
    );
  }

  const neutralMbtiRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-mbti",
      sessionId: quickMbtiSessionId,
      answers: buildNeutralMbtiAnswers(quickMbtiQuestions),
      source: "smoke-suite"
    })
  });
  addReport(
    report,
    "POST /api/evaluate quick-mbti neutral tie should use X display code",
    neutralMbtiRes.status === 200 &&
      neutralMbtiRes.body?.mbtiCode === "ENTJ" &&
      neutralMbtiRes.body?.mbtiDisplayCode === "XXXX" &&
      neutralMbtiRes.body?.mbtiAxisScores?.EI?.strength === "balanced" &&
      neutralMbtiRes.body?.mbtiStability === 0,
    `code=${neutralMbtiRes.body?.mbtiCode} display=${neutralMbtiRes.body?.mbtiDisplayCode}`
  );

  const sparseMbtiRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-mbti",
      sessionId: quickMbtiSessionId,
      answers: buildSparseMbtiAnswers(quickMbtiQuestions, 3),
      source: "smoke-suite"
    })
  });
  addReport(
    report,
    "POST /api/evaluate quick-mbti sparse answers should allow skips",
    sparseMbtiRes.status === 200 && typeof sparseMbtiRes.body?.mbtiSkipCount === "number",
    `skip=${sparseMbtiRes.body?.mbtiSkipCount}`
  );
  addReport(
    report,
    "quick-mbti sparse answers trigger precision note",
    sparseMbtiRes.body?.mbtiSkipCount > 5 && typeof sparseMbtiRes.body?.mbtiPrecisionNote === "string",
    `note=${sparseMbtiRes.body?.mbtiPrecisionNote ?? "missing"}`
  );

  const mismatchedSessionRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-star-mbti",
      sessionId: zodiacSessionId,
      answers: mbtiAnswers,
      birthDate: "1990-02-01",
      birthPlace: shanghai,
      tarotSpread
    })
  });
  addReport(
    report,
    "POST /api/evaluate mismatched session should fail",
    mismatchedSessionRes.status === 409,
    `status=${mismatchedSessionRes.status}`
  );

  const invalidTarotRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-star-mbti",
      sessionId,
      answers: mbtiAnswers,
      birthDate: "1990-02-01",
      birthPlace: shanghai,
      tarotSpread: { cards: [] }
    })
  });
  addReport(
    report,
    "POST /api/evaluate invalid tarotSpread should fail",
    invalidTarotRes.status === 400,
    `status=${invalidTarotRes.status}`
  );

  const missingBirthPlaceRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-star-mbti",
      sessionId,
      answers: mbtiAnswers,
      birthDate: "1990-02-01",
      tarotSpread
    })
  });
  addReport(
    report,
    "POST /api/evaluate missing birthPlace should fail",
    missingBirthPlaceRes.status === 400,
    `status=${missingBirthPlaceRes.status}`
  );

  const badDateRes = await request("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      testSlug: "quick-zodiac",
      sessionId: zodiacSessionId,
      answers: buildLegacyAnswers(quickZodiacQuestionIds, "bad-date"),
      birthDate: "bad-date"
    })
  });
  addReport(
    report,
    "POST /api/evaluate invalid birthDate should fail",
    badDateRes.status === 400,
    `status=${badDateRes.status}`
  );

  const boundaries = [
    "2000-01-19",
    "2000-01-20",
    "2000-02-18",
    "2000-02-19",
    "2000-03-20",
    "2000-03-21",
    "2000-12-21",
    "2000-12-22"
  ];
  for (const date of boundaries) {
    const zodiacRes = await request("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        testSlug: "quick-zodiac",
        sessionId: zodiacSessionId,
        answers: buildLegacyAnswers(quickZodiacQuestionIds, date),
        birthDate: date
      })
    });
    addReport(report, `Boundary date ${date}`, zodiacRes.status === 200 && !!zodiacRes.body?.zodiac, `status=${zodiacRes.status}`);
  }

  const patchRes = await request("/api/session", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, answeredCount: 10, currentIndex: 10 })
  });
  addReport(
    report,
    "PATCH /api/session",
    patchRes.status === 200 && patchRes.body?.sessionId === sessionId,
    `status=${patchRes.status}`
  );

  const absentRes = await request("/api/test/not-exist");
  addReport(report, "GET /api/test invalid slug should fail 404", absentRes.status === 404, `status=${absentRes.status}`);

  const missingResultRes = await request("/api/result/not-found-code");
  addReport(report, "GET /api/result/404", missingResultRes.status === 404, `status=${missingResultRes.status}`);

  for (const path of ["/", "/about", "/test/quick-star-mbti", "/test/quick-zodiac", "/test/quick-mbti", "/compare", "/admin"]) {
    const pageRes = await request(path);
    addReport(report, `GET page ${path}`, pageRes.status === 200, `status=${pageRes.status}`);
  }

  const compareMissingRes = await request("/compare");
  addReport(report, "GET /compare without params should render", compareMissingRes.status === 200, `status=${compareMissingRes.status}`);

  const compareInvalidRes = await request("/compare?a=bad&b=bad2");
  addReport(report, "GET /compare invalid pair should handle", compareInvalidRes.status === 200, `status=${compareInvalidRes.status}`);

  if (fullShareCode && quickMbtiShareCode) {
    const compareValidRes = await request(`/compare?a=${encodeURIComponent(fullShareCode)}&b=${encodeURIComponent(quickMbtiShareCode)}`);
    addReport(report, "GET /compare with valid codes", compareValidRes.status === 200, `status=${compareValidRes.status}`);
  }

  if (fullShareCode) {
    const deleteRes = await request(`/api/result/${fullShareCode}`, { method: "DELETE" });
    addReport(report, "DELETE /api/result/{shareCode}", deleteRes.status === 200, `status=${deleteRes.status}`);

    const deletedFetchRes = await request(`/api/result/${fullShareCode}`);
    addReport(
      report,
      "GET /api/result/{shareCode} after delete should 404",
      deletedFetchRes.status === 404,
      `status=${deletedFetchRes.status}`
    );
  }

  const allPass = report.every((item) => item.ok);
  if (!allPass) {
    console.log("SUMMARY: FAIL");
    process.exit(1);
  }

  console.log("SUMMARY: PASS");
}

run().catch((error) => {
  console.error("Smoke test failed:", error.message);
  process.exit(1);
});
