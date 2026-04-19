import { QuizClient } from "@/components/QuizClient";
import { getConfigOrFail } from "@/lib/config-store";

type Params = { slug: string };

export default async function TestPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const config = await getConfigOrFail();
  const test = config.tests.find((item) => item.slug === slug && item.active);

  if (!test) {
    return <div className="text-sm text-slate-600">测试不存在或已下线。</div>;
  }

  const questions = test.questionIds
    .map((qid) => config.questions.find((question) => question.id === qid))
    .filter((question) => Boolean(question) && question!.active) as typeof config.questions;

  return (
    <QuizClient
      test={test}
      questions={questions}
      disclaimer={config.disclaimer}
      previewConfig={{
        mbtiProfiles: config.mbtiProfiles,
        zodiacProfiles: config.zodiacProfiles,
        tarotProfiles: config.tarotProfiles ?? {},
        baziProfiles: config.baziProfiles ?? {},
        astroProfiles: config.astroProfiles ?? {}
      }}
    />
  );
}
