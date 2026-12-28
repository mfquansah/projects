import { Wrap } from "@/components/Chrome";
import { loadEvidence } from "@/lib/data";
import AdviseView from "@/components/AdviseView";
export const metadata = { title: "Find the right AI · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  const slim = ev.status === "ok" ? { ...ev.data, runs: ev.data.runs.map((r) => ({ ...r, artifacts: [] })), audit_runs: [] } : null;
  return <Wrap><AdviseView data={slim} /></Wrap>;
}
