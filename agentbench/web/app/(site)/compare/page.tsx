import { loadEvidence } from "@/lib/data";
import { Wrap } from "@/components/Chrome";
import { DataError } from "@/components/ui";
import CompareView from "@/components/CompareView";
export const metadata = { title: "Compare tools · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  return (<Wrap><div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Compare tools</h1><p className="mt-1 max-w-prose text-muted">Claude Code and Codex on the same five tasks, graded independently. Pick a task type to narrow it down; every mark opens its evaluation record.</p></div>
    {ev.status !== "ok" ? <DataError message={ev.message} /> : <CompareView data={ev.data} />}</div></Wrap>);
}
