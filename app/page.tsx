import type { Metadata } from "next";
import Link from "next/link";
import { HomeClient } from "@/components/HomeClient";

export const metadata: Metadata = {
  title: "人格样本间",
  description: "MBTI、星座、塔罗、八字、星盘。五种方式给你做切片。每一份都是你，但没有一份是完整的你。",
  openGraph: {
    title: "人格样本间",
    description: "MBTI、星座、塔罗、八字、星盘。五种方式给你做切片。每一份都是你，但没有一份是完整的你。"
  },
  twitter: {
    card: "summary_large_image",
    title: "人格样本间",
    description: "MBTI、星座、塔罗、八字、星盘。五种方式给你做切片。每一份都是你，但没有一份是完整的你。"
  }
};

const cards = [
  {
    slug: "quick-star-mbti",
    title: "五份样本测试",
    description: "一次走完 MBTI、星座、塔罗、八字和星盘，最后看到五份并列展开的样本。",
    duration: "约 9 分钟"
  },
  {
    slug: "quick-mbti",
    title: "MBTI 样本",
    description: "28 道单选情境题，给你一份来自 MBTI 体系的独立切片。",
    duration: "约 5 分钟"
  },
  {
    slug: "quick-zodiac",
    title: "星座速测",
    description: "用更轻的路径看一份星座样本，快速进入这套语言。",
    duration: "约 1 分钟"
  }
];

export default function HomePage() {
  return (
    <section className="home-shell">
      <div className="apple-card home-hero">
        <div className="space-y-4 md:space-y-6">
          <h1 className="home-title">人格样本间</h1>
          <p className="home-subtitle">
            MBTI、星座、塔罗、八字、星盘。五种方式给你做切片。每一份都是你，但没有一份是完整的你。
          </p>
        </div>
        <div className="pt-1 md:pt-0">
          <Link href="/test/quick-star-mbti" className="apple-btn-primary min-w-[148px]">
            开始测试
          </Link>
        </div>
      </div>

      <HomeClient />

      <div className="home-card-list">
        {cards.map((card) => (
          <Link key={card.slug} href={`/test/${card.slug}`} className="group apple-card block transition hover:-translate-y-0.5">
            <h2 className="text-xl font-semibold text-slate-900 md:text-[22px]">{card.title}</h2>
            <p className="mt-2 text-[15px] leading-[1.75] text-slate-600 md:text-base md:leading-[1.8]">{card.description}</p>
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="apple-chip">{card.duration}</span>
              <span className="text-sm text-[var(--apple-accent)]">进入</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
