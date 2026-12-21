import { loadEvidence } from "@/lib/data";
import { DataError } from "@/components/ui";
import CompareView from "@/components/CompareView";
export const metadata = { title: "Compare agents · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  return (<div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Compare agents</h1><p className="mt-1 max-w-prose text-muted">Independently graded results per agent configuration. Every number links back to recorded runs. Results are tied to the configurations and dates shown.</p></div>
    {ev.status !== "ok" ? <DataError message={ev.message} /> : <CompareView data={ev.data} />}</div>);
}
