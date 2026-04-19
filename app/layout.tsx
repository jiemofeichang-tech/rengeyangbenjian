import Link from "next/link";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteHeaderNav } from "@/components/SiteHeaderNav";
import "./globals.css";

const brandTitle = "人格样本间";
const brandDescription =
  "MBTI、星座、塔罗、八字、星盘。五种方式给你做切片。每一份都是你，但没有一份是完整的你。";

export const metadata: Metadata = {
  title: brandTitle,
  description: brandDescription,
  applicationName: brandTitle,
  openGraph: {
    title: brandTitle,
    description: brandDescription,
    siteName: brandTitle,
    type: "website",
    locale: "zh_CN"
  },
  twitter: {
    card: "summary_large_image",
    title: brandTitle,
    description: brandDescription
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="text-slate-900">
        <div className="page-shell">
          <header className="mb-6 apple-header md:mb-8">
            <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="text-[28px] font-semibold tracking-tight text-slate-950 md:text-[32px]">{brandTitle}</div>
              </div>
              <SiteHeaderNav />
            </div>
          </header>
          <main className="min-w-0 flex-1">{children}</main>
          <footer className="site-footer">
            <p>© 2026 人格样本间</p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <Link href="/about" className="transition hover:text-slate-900">
                关于我们
              </Link>
              <span>正式说明与隐私说明见关于我们</span>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
