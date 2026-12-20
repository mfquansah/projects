import { loadEvidence } from "@/lib/data";
import { DataError } from "@/components/ui";
import DecisionView from "@/components/DecisionView";
export const metadata = { title: "Decision guide · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  return (<div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Decision guide</h1><p className="mt-1 max-w-prose text-muted">Gated, rule-based suggestions for a workload and your constraints. Experimental.</p></div>
    {ev.status !== "ok" ? <DataError message={ev.message} /> : <DecisionView data={ev.data} />}</div>);
}
