import Link from "next/link";
import { Brand, StatusBanner } from "@/components/Chrome";
import { loadEvidence } from "@/lib/data";

const PRIMARY = [["/advise/", "Find a tool"], ["/tools/", "Explore tools"], ["/compare/", "Evaluations"], ["/methodology/", "Methodology"], ["/case-study/", "Product case study"], ["/about/", "About"]] as const;
export default function Layout({ children }: { children: React.ReactNode }) {
  const ev = loadEvidence();
  return (
    <div className="min-h-screen">
      <StatusBanner ev={ev} />
      <header className="border-b border-line bg-surface"><div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Brand />
        <nav aria-label="Primary" className="hidden items-center gap-x-5 text-sm md:flex">{PRIMARY.map(([h, l]) => <Link key={h} href={h} className="hover:underline">{l}</Link>)}</nav>
        <details className="relative md:hidden"><summary className="cursor-pointer rounded border border-ink px-3 py-1.5 text-sm text-ink">Menu</summary>
          <nav aria-label="Primary (menu)" className="absolute right-0 z-10 mt-2 w-56 rounded-md border border-line bg-ground p-2 shadow-sm">{PRIMARY.map(([h, l]) => <Link key={h} href={h} className="block rounded px-3 py-2 text-[15px] hover:bg-sunken">{l}</Link>)}</nav></details></div></header>
      <main id="main">{children}</main>
      <footer className="border-t border-line bg-sunken"><div className="mx-auto max-w-[1120px] px-4 py-8 text-sm text-muted sm:px-8">
        <p className="max-w-3xl">Independent project. Not affiliated with or endorsed by any evaluated tool provider or prospective employer. This site is read-only: it cannot start an agent run.</p>
        <p className="mt-2">Michael Quansah · <Link className="underline" href="/about/">About Me</Link> · <a className="underline" href="https://michaelquansah.com/">Personal website</a></p>
        <p className="mt-2">More: <Link className="underline" href="/lab/">Evaluation Lab</Link> · <Link className="underline" href="/find/">Evaluated coding comparison</Link> · <Link className="underline" href="/request-evaluation/">Request an evaluation</Link> · <Link className="underline" href="/requests/">Evaluation plans</Link> · <Link className="underline" href="/backlog/">Evaluation backlog</Link></p></div></footer>
    </div>
  );
}
