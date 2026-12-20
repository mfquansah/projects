import Link from "next/link";
import { Brand, StatusBanner } from "@/components/Shell";
import { loadEvidence } from "@/lib/data";
import { linkBtn } from "@/components/ui";

export default function Layout({ children }: { children: React.ReactNode }) {
  const ev = loadEvidence();
  return (
    <div className="min-h-screen">
      <StatusBanner ev={ev} />
      <header className="border-b border-line bg-surface"><div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Brand />
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-5 text-sm"><Link href="/workbench/" className="hover:underline">Evaluations</Link><Link href="/#how" className="hover:underline">How it works</Link><Link href="/methodology/" className="hover:underline">Methodology</Link><Link href="/workbench/" className={linkBtn}>Open the workbench</Link></nav></div></header>
      <main id="main">{children}</main>
      <footer className="border-t border-line bg-sunken"><div className="mx-auto max-w-[1120px] px-4 py-8 text-sm text-muted sm:px-8">
        <p className="max-w-3xl">An independent prototype built with generative AI under the direction of Michael Quansah. Synthetic task data and documented evaluation methods are used throughout. Results reflect the specific tested configurations and are not endorsed by Millennium or any AI provider.</p></div></footer>
    </div>
  );
}
