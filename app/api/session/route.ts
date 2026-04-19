import { NextResponse } from "next/server";
import { nowIso, pickAB, makeId } from "@/lib/utils";
import { getConfigOrFail } from "@/lib/config-store";
import { readSessions, saveSession } from "@/lib/storage";
import { getSession } from "@/lib/storage";
import type { SessionRecord } from "@/lib/schema";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    testSlug: string;
    source?: string;
    referrer?: string;
  };
  const { testSlug, source, referrer } = body;

  if (!testSlug) {
    return NextResponse.json({ error: "缺少 testSlug" }, { status: 400 });
  }

  const config = await getConfigOrFail();
  const test = config.tests.find((item) => item.slug === testSlug && item.active);
  if (!test) {
    return NextResponse.json({ error: "测试不存在" }, { status: 404 });
  }

  const allocation = config.abAllocation[test.slug] ?? { A: 100, B: 0 };
  const allQuestions = test.questionIds
    .map((qid) => config.questions.find((q) => q.id === qid))
    .filter((q) => q && q.active) as typeof config.questions;

  const now = nowIso();
  const session: SessionRecord = {
    sessionId: makeId("s"),
    testSlug,
    createdAt: now,
    startedAt: now,
    lastSeenAt: now,
    source,
    referrer,
    abVariant: body && body.testSlug ? pickAB(allocation) : test.defaultABVariant,
    complete: false,
    answeredCount: 0,
    totalCount: allQuestions.length
  };

  await saveSession(session);
  const all = await readSessions();
  const exists = all.find((i) => i.sessionId === session.sessionId);
  return NextResponse.json({ sessionId: session.sessionId, abVariant: session.abVariant, totalCount: session.totalCount, exists: Boolean(exists) });
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
    answeredCount?: number;
    currentIndex?: number;
    lastQuestionSection?: string;
  };

  if (!body.sessionId) {
    return NextResponse.json({ error: "缺少 sessionId" }, { status: 400 });
  }

  const session = await getSession(body.sessionId);
  if (!session) {
    return NextResponse.json({ error: "会话不存在" }, { status: 404 });
  }

  const next: SessionRecord = {
    ...session,
    lastSeenAt: nowIso(),
    answeredCount: typeof body.answeredCount === "number" ? Math.max(0, body.answeredCount) : session.answeredCount
  };
  await saveSession(next);
  return NextResponse.json({
    sessionId: next.sessionId,
    answeredCount: next.answeredCount,
    lastSeenAt: next.lastSeenAt
  });
}
