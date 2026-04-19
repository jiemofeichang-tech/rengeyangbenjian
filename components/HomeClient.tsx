"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTestNameLabel } from "@/lib/labels";

type ReminderStorage = {
  code: string;
  at: number;
  testSlug: string;
  testName: string;
  when: string;
};

const REMINDER_KEY = "next-quiz-reminder";
const PERSONALIZATION_OPT_OUT_KEY = "personalization-opt-out";

export function HomeClient() {
  const [reminder, setReminder] = useState<ReminderStorage | null>(null);

  useEffect(() => {
    if (localStorage.getItem(PERSONALIZATION_OPT_OUT_KEY) === "1") {
      localStorage.removeItem(REMINDER_KEY);
      return;
    }

    const raw = localStorage.getItem(REMINDER_KEY);
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as ReminderStorage;
      if (parsed.at && parsed.code && parsed.at <= Date.now()) {
        setReminder(parsed);
      }
    } catch {
      localStorage.removeItem(REMINDER_KEY);
    }
  }, []);

  if (!reminder) {
    return null;
  }

  const clearReminder = () => {
    localStorage.removeItem(REMINDER_KEY);
    setReminder(null);
  };

  const targetTest = reminder.testSlug || "quick-star-mbti";
  const targetTestName = getTestNameLabel(targetTest, reminder.testName);

  return (
    <div className="apple-card border-amber-200/70 bg-amber-50">
      <p className="text-[15px] leading-[1.75] text-amber-900/90 md:text-base">
        你上次完成的《{targetTestName}》已经到了复测时间，之前设置的 3 天提醒现在生效了。
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link href={`/test/${targetTest}`} className="apple-btn-primary">
          继续作答
        </Link>
        <button onClick={clearReminder} className="apple-btn">
          暂不提醒
        </button>
      </div>
    </div>
  );
}
