import { loadEvidence } from "@/lib/data";
import { Wrap } from "@/components/Chrome";
import IntakeView from "@/components/IntakeView";
export const metadata = { title: "Requests · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  return (<Wrap><div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Draft an evaluation plan</h1><p className="mt-1 max-w-prose text-muted">For a task AgentBench hasn’t evaluated yet. Drafting a plan is not running an evaluation: it only produces an editable proposal in your browser, and nothing is executed.</p></div>
    <IntakeView knownConfigs={ev.status === "ok" ? ev.data.configs.map((c) => c.config_id) : []} /></div></Wrap>);
}
