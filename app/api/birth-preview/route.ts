import { NextResponse } from "next/server";
import { buildBirthReadings } from "@/lib/birth-readings";
import { getConfigOrFail } from "@/lib/config-store";
import type { BirthPlace } from "@/lib/schema";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    birthDate?: string;
    birthTime?: string;
    birthPlace?: BirthPlace;
  };

  if (!body.birthDate) {
    return NextResponse.json({ error: "缺少出生日期" }, { status: 400 });
  }

  if (!body.birthPlace) {
    return NextResponse.json({ error: "缺少出生地" }, { status: 400 });
  }

  try {
    const config = await getConfigOrFail();
    const readings = buildBirthReadings(config, body.birthDate, body.birthTime, body.birthPlace);
    return NextResponse.json(readings);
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
}
