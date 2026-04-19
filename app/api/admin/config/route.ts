import { NextResponse } from "next/server";
import { getConfigOrFail, writeConfig } from "@/lib/config-store";
import type { EvalConfig } from "@/lib/schema";

export async function GET() {
  const config = await getConfigOrFail();
  return NextResponse.json(config);
}

export async function POST(request: Request) {
  const next = (await request.json().catch(() => null)) as EvalConfig | null;
  if (!next) {
    return NextResponse.json({ error: "JSON 请求体无效" }, { status: 400 });
  }

  if (!Array.isArray(next.tests) || !Array.isArray(next.questions)) {
    return NextResponse.json({ error: "配置结构无效" }, { status: 400 });
  }

  await writeConfig(next);
  return NextResponse.json({ ok: true });
}
