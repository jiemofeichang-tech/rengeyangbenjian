import type { Metadata } from "next";
import type { ReactNode } from "react";

const title = "人格样本间";
const description = "五段独立的解读，来自五个不同的体系。";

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

export default function ResultLayout({ children }: { children: ReactNode }) {
  return children;
}
