"use client";

import Link from "next/link";
import { LaunchLink } from "./LaunchLink";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/case-study", label: "Product Case Study" },
  { href: "/lab", label: "Evaluation Lab" },
] as const;

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[0.22em]">
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <circle cx="11" cy="11" r="9.5" stroke="#0f1a2b" strokeWidth="1.4" />
        <ellipse cx="11" cy="11" rx="4" ry="9.5" stroke="#2160b8" strokeWidth="1.4" />
      </svg>
      MERIDIAN
    </Link>
  );
}

function LaunchButton({ className = "" }: { className?: string }) {
  return (
    <LaunchLink className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-blue px-4 py-2 text-sm md:px-5 md:py-2.5 font-semibold text-white hover:bg-[#1b52a0] ${className}`}>
      Launch App <span aria-hidden>→</span>
    </LaunchLink>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="relative border-b border-line">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-10 md:py-[18px]">
        <Wordmark />
        <nav aria-label="Primary" className="hidden gap-8 text-sm md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined}
              className={`border-b-[1.5px] py-1 ${on(n.href) ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <LaunchButton />
          <details className="group relative md:hidden">
            <summary className="cursor-pointer list-none rounded-full border border-line px-3.5 py-1.5 text-[13px] [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Menu</span><span className="hidden group-open:inline">Close</span>
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 top-full z-20 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-lg">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={`block rounded-xl px-3 py-2.5 text-sm ${on(n.href) ? "bg-paper font-semibold" : ""}`}>{n.label}</Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
