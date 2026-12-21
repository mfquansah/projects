"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const DEMO_HREF = "/game/?id=99000001";
const NAV = [
  { href: "/", label: "Overview" },
  { href: "/case-study/", label: "Product Case Study" },
  { href: DEMO_HREF, label: "Try CourtIQ" },
  { href: "/about/", label: "About Me" },
] as const;

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2 text-2xl font-semibold">
      <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#6df2c9" /><path d="M5 15 Q15 5 25 15 M5 15 Q15 25 25 15" stroke="#0d1238" strokeWidth="2.2" fill="none" /></svg>CourtIQ
    </Link>
  );
}

export default function SiteHeader() {
  const path = usePathname() ?? "/";
  const on = (h: string) => (h === "/" ? path === "/" : !h.startsWith("/game") && path.startsWith(h.replace(/\/$/, "")));
  return (
    <header className="border-b border-ink-700">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-3 px-6 py-5">
        <Wordmark />
        <nav aria-label="Primary" className="flex flex-wrap gap-x-7 gap-y-2 text-[15px]">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined}
              className={`border-b-2 py-1 ${on(n.href) ? "border-mint text-paper" : "border-transparent text-paper-dim hover:text-paper"} ${n.href === DEMO_HREF ? "text-mint" : ""}`}>{n.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
