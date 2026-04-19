import { NextResponse } from "next/server";
import { getSession, saveSession } from "@/lib/storage";
import { isValidTarotSpread, generateTarotSpread } from "@/lib/tarot";
import { nowIso } from "@/lib/utils";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
  };

  if (!body.sessionId) {
    return NextResponse.json({ error: "缺少 sessionId" }, { status: 400 });
  }

  const session = await getSession(body.sessionId);
  if (!session) {
    return NextResponse.json({ error: "会话不存在" }, { status: 404 });
  }

  if (isValidTarotSpread(session.tarotSpread)) {
    return NextResponse.json({
      tarotSpread: session.tarotSpread
    });
  }

  const tarotSpread = generateTarotSpread(session.sessionId);
  await saveSession({
    ...session,
    tarotSpread,
    lastSeenAt: nowIso()
  });

  return NextResponse.json({
    tarotSpread
  });
}
