import { NextResponse } from "next/server";
import { getConfigOrFail } from "@/lib/config-store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const params = await context.params;
  const config = await getConfigOrFail();
  const test = config.tests.find((item) => item.slug === params.slug && item.active);
  if (!test) {
    return NextResponse.json({ error: "测试不存在" }, { status: 404 });
  }

  const questions = test.questionIds
    .map((qid) => config.questions.find((q) => q.id === qid))
    .filter((q) => Boolean(q)) as typeof config.questions;

  return NextResponse.json({
    test,
    questions,
    disclaimer: config.disclaimer
  });
}
