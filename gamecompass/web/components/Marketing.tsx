import Link from "next/link";
import type { ReactNode } from "react";

const REPO = "https://github.com/mfquansah/gamecompass";
export const repoUrl = REPO;

export function SiteNav({ active, overlay = false }: { active: "overview" | "case" | "eval"; overlay?: boolean }) {
  const L = ({ href, k, children }: { href: string; k: string; children: ReactNode }) => (
    <Link href={href} aria-current={active === k ? "page" : undefined} className={`px-2 py-2 hover:text-warm ${active === k ? "text-warm" : "text-[#C9CEE2]"}`}>{children}</Link>
  );
  return (
    <header className={`${overlay ? "relative z-10" : ""} mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-6`}>
      <Link href="/" className="flex items-center gap-3 font-display text-lg font-bold uppercase tracking-[.06em]"><span aria-hidden className="h-[30px] w-[30px] rounded-full bg-violet" />GameCompass</Link>
      <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-4 text-[15px] sm:gap-x-6">
        <L href="/" k="overview">Overview</L><L href="/case-study" k="case">Case study</L><L href="/behind" k="eval">Evaluation</L>
        <Link href="/demo" className="rounded bg-violet px-5 py-2.5 font-bold text-ground hover:brightness-110">Launch demo</Link>
      </nav>
    </header>
  );
}

export const Eyebrow = ({ children, color = "text-lav" }: { children: ReactNode; color?: string }) => (
  <p className={`text-[13px] font-semibold uppercase tracking-[.12em] ${color}`}>{children}</p>
);

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-24 max-w-[1120px] px-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-[15px] text-muted">
        <span>Michael Quansah · Independent prototype</span>
        <span className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/case-study" className="hover:text-warm">Case study</Link><Link href="/behind" className="hover:text-warm">Evaluation</Link>
          <a href={REPO} className="hover:text-warm">Source code</a>
          <Link href="/demo" className="rounded bg-violet px-5 py-2.5 font-bold text-ground hover:brightness-110">Launch demo</Link>
        </span>
      </div>
    </footer>
  );
}
