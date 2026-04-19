import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "人格样本间",
  description: "关于人格样本间的结果边界、正式说明与隐私处理方式。"
};

export default function AboutPage() {
  return (
    <section className="space-y-6">
      <div className="apple-card">
        <h1 className="text-3xl font-bold text-slate-900">关于人格样本间</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
          人格样本间把 MBTI、星座、塔罗、生辰八字和星盘宫位放在同一个产品里，但不把它们硬揉成单一答案。你会看到的是几份并列摆开的样本，而不是一个被盖章的结论。
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="apple-card">
          <h2 className="text-xl font-semibold text-slate-900">正式说明</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            站内内容用于自我观察、趣味阅读与产品体验，不替代医学、心理、法律、求职、财务等专业判断。如果你正在处理高风险决策，请优先参考真实经验、可信数据与专业意见。
          </p>
        </div>

        <div className="apple-card">
          <h2 className="text-xl font-semibold text-slate-900">隐私说明</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            出生信息只用于本次计算。浏览器会在本地保存草稿，便于中断后继续；结果落库时只保留结果标签、分享码和非敏感摘要，不把出生日期、出生时间和出生地原文写进结果存档。
          </p>
        </div>
      </div>

      <div className="apple-card">
        <h2 className="text-xl font-semibold text-slate-900">怎么看这些样本</h2>
        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
          <li>先看哪一份让你有反应，再决定要不要继续看别的体系。</li>
          <li>如果几份样本重复提到同一类倾向，那是一条值得留意的线索。</li>
          <li>如果几份样本彼此矛盾，也不用急着调和，先回到你自己的真实经验。</li>
        </ul>
      </div>
    </section>
  );
}
