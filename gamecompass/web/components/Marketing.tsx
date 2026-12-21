import Link from "next/link";
import type { ReactNode } from "react";

const REPO = "https://github.com/mfquansah/gamecompass";
export const repoUrl = REPO;

export function SiteNav({ active, overlay = false }: { active: "overview" | "case" | "about" | "eval"; overlay?: boolean }) {
  const L = ({ href, k, children }: { href: string; k: string; children: ReactNode }) => (
    <Link href={href} aria-current={active === k ? "page" : undefined} className={`px-2 py-2 hover:text-warm ${active === k ? "text-warm" : "text-[#C9CEE2]"}`}>{children}</Link>
  );
  return (
    <header className={`${overlay ? "relative z-10" : ""} mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-6`}>
      <Link href="/" className="flex items-center gap-3 font-display text-lg font-bold uppercase tracking-[.06em]"><span aria-hidden className="h-[30px] w-[30px] rounded-full bg-violet" />GameCompass</Link>
      <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-4 text-[15px] sm:gap-x-6">
        <L href="/" k="overview">Overview</L><L href="/case-study" k="case">Product case study</L><L href="/about" k="about">About me</L>
        <Link href="/demo" className="rounded bg-violet px-5 py-2.5 font-bold text-ground hover:brightness-110">Try GameCompass</Link>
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
        <span>Independent project by Michael Quansah. Not affiliated with Amazon Luna.</span>
        <span className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/case-study" className="hover:text-warm">Case study</Link><Link href="/about" className="hover:text-warm">About me</Link>
          <a href={REPO} className="hover:text-warm">Source code</a>
          <Link href="/demo" className="rounded bg-violet px-5 py-2.5 font-bold text-ground hover:brightness-110">Try GameCompass</Link>
        </span>
      </div>
    </footer>
  );
}

/** Architecture diagram. `dashed` boxes are future or private, not part of the public prototype. */
export function Diagram() {
  const Box = ({ children, dashed = false, strong = false }: { children: ReactNode; dashed?: boolean; strong?: boolean }) => (
    <div className={`rounded-[10px] px-4 py-3 text-center text-[15px] ${strong ? "bg-violet font-bold text-ground" : "bg-surface text-[#C9CEE2]"} ${dashed ? "border border-dashed border-[#4a5280]" : "border border-line"}`}>{children}</div>
  );
  const Down = () => <div aria-hidden className="py-2 text-center text-lav">↓</div>;
  return (
    <figure className="rounded-[20px] border border-line bg-[#12172a] p-5 sm:p-7">
      <div className="grid gap-3 sm:grid-cols-3"><Box>Player preferences<br /><span className="text-sm text-muted">typed or chosen</span></Box><Box dashed>Behavioral signals<br /><span className="text-sm text-muted">private research only</span></Box><Box>Context<br /><span className="text-sm text-muted">group, play mode, rating</span></Box></div>
      <Down />
      <Box strong>Personalization service<br /><span className="text-sm font-normal">Retrieval · Ranking · Eligibility · Feedback</span></Box>
      <Down />
      <div className="grid gap-3 sm:grid-cols-3"><Box>Discovery<br /><span className="text-sm text-muted">built</span></Box><Box>Game Night<br /><span className="text-sm text-muted">built, thin data</span></Box><Box dashed>Cross-device experiences<br /><span className="text-sm text-muted">opportunity, not built</span></Box></div>
      <figcaption className="mt-4 text-sm text-[#9AA1BC]">Solid boxes exist in the prototype. Dashed boxes are a private research input or a future idea.</figcaption>
    </figure>
  );
}
