import type { Metadata } from "next";
import type { ReactNode } from "react";

const title = "人格样本间";
const description = "MBTI、星座、塔罗、八字、星盘。五种方式给你做切片。每一份都是你，但没有一份是完整的你。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title,
    description
  }
};

export default function TestLayout({ children }: { children: ReactNode }) {
  return children;
}
