import { loadEvidence } from "@/lib/data";
import IntakeView from "@/components/IntakeView";
export const metadata = { title: "Requests · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  return (<div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Request an evaluation</h1><p className="mt-1 max-w-prose text-muted">Turn a practical question into a transparent, editable evaluation plan. Drafting is local to your browser.</p></div>
    <IntakeView knownConfigs={ev.status === "ok" ? ev.data.configs.map((c) => c.config_id) : []} /></div>);
}
