import Link from "next/link";
import type { Loaded } from "@/lib/types";
import { Banner } from "./ui";

export function StatusBanner({ ev }: { ev: Loaded }) {
  if (ev.status !== "ok") return null;
  if (ev.synthetic) return <Banner tone="red"><strong>SYNTHETIC TEST DATA.</strong> These records are generated for UI testing and are not benchmark results. Never deploy this build.</Banner>;
  if (ev.data.counts.runs_executed === 0) return <Banner>No agent has been evaluated yet, so no results are shown.</Banner>;
  return null;
}
export const Brand = () => (<Link href="/" className="inline-flex items-center gap-2 font-semibold text-ink"><span aria-hidden className="grid gap-[3px]"><i className="block h-[2px] w-[18px] bg-ink" /><i className="block h-[2px] w-3 bg-teal" /><i className="block h-[2px] w-[18px] bg-ink" /></span>AgentBench</Link>);
export const Wrap = ({ children }: { children: React.ReactNode }) => <div className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-8">{children}</div>;
