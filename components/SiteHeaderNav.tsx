"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function getNavLinkClass(isActive: boolean, variant: "home" | "secondary") {
  const base = "apple-nav-link";

  if (isActive) {
    return `${base} apple-nav-link-active`;
  }

  return variant === "home" ? `${base} apple-nav-link-home` : `${base} apple-nav-link-secondary`;
}

export function SiteHeaderNav() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAbout = pathname?.startsWith("/about") ?? false;

  return (
    <nav className="apple-nav" aria-label="站点导航">
      <Link href="/" className={getNavLinkClass(isHome, "home")}>
        {isHome ? "首页" : "返回首页"}
      </Link>
      <Link href="/about" className={getNavLinkClass(isAbout, "secondary")}>
        关于我们
      </Link>
    </nav>
  );
}
