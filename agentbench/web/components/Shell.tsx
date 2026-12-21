import Link from "next/link";
import type { ReactNode } from "react";
import Nav from "./Nav";
import type { Loaded } from "@/lib/types";
import { Banner } from "./ui";

export function StatusBanner({ ev }: { ev: Loaded }) {
  if (ev.status !== "ok") return null;
  if (ev.synthetic) return <Banner tone="red"><strong>SYNTHETIC TEST DATA.</strong> These records are generated for UI testing and are not benchmark results. Never deploy this build.</Banner>;
  if (ev.data.counts.runs_executed === 0) return <Banner>Pilot in progress: no coding agent has been run yet. Every figure here is derived from recorded runs, so none are shown.</Banner>;
  return null;
}
export const Brand = () => (<Link href="/" className="inline-flex items-center gap-2 font-semibold text-ink"><span aria-hidden className="grid gap-[3px]"><i className="block h-[2px] w-[18px] bg-ink" /><i className="block h-[2px] w-3 bg-teal" /><i className="block h-[2px] w-[18px] bg-ink" /></span>AgentBench</Link>);

export default function Shell({ ev, children }: { ev: Loaded; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <StatusBanner ev={ev} />
      <header className="border-b border-line bg-sunken px-4 py-3 lg:hidden">
        <div className="flex items-center justify-between"><Brand />
          <details className="relative"><summary className="cursor-pointer rounded border border-ink px-3 py-1.5 text-sm text-ink">Menu</summary>
            <div className="absolute right-0 z-10 mt-2 w-60 rounded-md border border-line bg-ground p-2 shadow-sm"><Nav /></div></details></div>
      </header>
      <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden min-h-screen border-r border-line bg-sunken p-4 lg:block"><div className="mb-6 px-3"><Brand /></div><Nav />
          <p className="mt-8 px-3 text-xs leading-relaxed text-muted">Independent prototype. Explore the plan and published evidence. New evaluations are run in a controlled environment; this site cannot start an agent run.</p></aside>
        <main id="main" className="mx-auto w-full min-w-0 max-w-[1180px] px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
