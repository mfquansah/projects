import Link from "next/link";
import { Brand, StatusBanner } from "@/components/Shell";
import { loadEvidence } from "@/lib/data";
import { primaryBtn } from "@/components/ui";

export default function Layout({ children }: { children: React.ReactNode }) {
  const ev = loadEvidence();
  return (
    <div className="min-h-screen">
      <StatusBanner ev={ev} />
      <header className="border-b border-line bg-surface"><div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Brand />
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><Link href="/" className="hover:underline">Overview</Link><Link href="/case-study/" className="hover:underline">Product Case Study</Link><Link href="/about/" className="hover:underline">About Me</Link><Link href="/workbench/" className={primaryBtn}>Explore AgentBench</Link></nav></div></header>
      <main id="main">{children}</main>
      <footer className="border-t border-line bg-sunken"><div className="mx-auto max-w-[1120px] px-4 py-8 text-sm text-muted sm:px-8">
        <p className="max-w-3xl">Independent project. Not affiliated with or endorsed by any evaluated tool provider or prospective employer.</p>
        <p className="mt-2">Michael Quansah · <Link className="underline" href="/about/">About Me</Link> · <a className="underline" href="https://michaelquansah.com/">Personal website</a> · <Link className="underline" href="/methodology/">Methodology</Link> · Independent prototype</p></div></footer>
    </div>
  );
}
