"use client";

import { getMbtiAxisLabel, getMbtiStrengthLabel } from "@/lib/labels";
import type { MbtiAxisScores, MbtiReport } from "@/lib/schema";

function AxisBars({ axisScores }: { axisScores?: MbtiAxisScores }) {
  if (!axisScores) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-medium text-slate-900">四维强度条</p>
      <div className="mt-4 space-y-4">
        {Object.values(axisScores).map((axisScore) => (
          <div key={axisScore.axis} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-slate-900">
                {getMbtiAxisLabel(axisScore.axis)} · {axisScore.displayLetter}
              </span>
              <span className="text-slate-500">
                {axisScore.strengthPercent}% · {getMbtiStrengthLabel(axisScore.strength)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[var(--apple-accent)] transition-all"
                style={{ width: `${Math.max(axisScore.percentLeft, axisScore.percentRight)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {axisScore.leftLetter} {axisScore.percentLeft}%
              </span>
              <span>
                {axisScore.rightLetter} {axisScore.percentRight}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailContent({
  report,
  disclaimer
}: {
  report: MbtiReport;
  disclaimer: string;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {report.narratives.map((narrative) => (
          <div key={narrative.axis} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">{narrative.label}</p>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">{narrative.activeLetter}</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{narrative.summary}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm text-slate-500">你的 3 个关键选择</p>
        {report.keyChoices.length > 0 ? (
          <div className="mt-4 space-y-4">
            {report.keyChoices.map((choice, index) => (
              <div key={`${choice.questionId}-${choice.choiceLetter}`} className="rounded-2xl border border-white/70 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">
                  {index + 1}. {choice.tag}
                </p>
                <p className="mt-2 text-sm text-slate-700">{choice.choiceText}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{choice.interpretation}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-600">你这次跳过了较多题目，系统暂时抓不到足够鲜明的关键选择。</p>
        )}
      </div>

      <div className="space-y-3 text-sm">
        <p className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-600">{disclaimer}</p>
        {report.honesty.message ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">{report.honesty.message}</p>
        ) : null}
        {report.precisionNote ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">{report.precisionNote}</p>
        ) : null}
      </div>
    </div>
  );
}

export function MbtiReportCard({
  report,
  axisScores,
  disclaimer,
  compact = false,
  defaultOpen = false
}: {
  report?: MbtiReport;
  axisScores?: MbtiAxisScores;
  disclaimer: string;
  compact?: boolean;
  defaultOpen?: boolean;
}) {
  if (!report) {
    return null;
  }

  if (compact) {
    return (
      <div className="apple-card">
        <p className="text-sm text-slate-500">MBTI 风格测试</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-900">
          {report.displayCode} · {report.subtitle}
        </h2>
        <p className="mt-3 text-sm text-slate-600">这部分先给你四维强度和一句主线，展开后再看四段解读与 3 个关键选择。</p>
        <div className="mt-4">
          <AxisBars axisScores={axisScores} />
        </div>
        <details className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3" open={defaultOpen}>
          <summary className="cursor-pointer text-sm font-medium text-slate-900">展开查看四维解读与 3 个关键选择</summary>
          <div className="mt-4">
            <DetailContent report={report} disclaimer={disclaimer} />
          </div>
        </details>
      </div>
    );
  }

  return (
    <div className="apple-card space-y-5">
      <div>
        <p className="text-sm text-slate-500">MBTI 风格测试结果</p>
        <h2 className="mt-1 text-3xl font-semibold text-slate-900">
          {report.displayCode} · {report.subtitle}
        </h2>
      </div>
      <AxisBars axisScores={axisScores} />
      <DetailContent report={report} disclaimer={disclaimer} />
    </div>
  );
}

