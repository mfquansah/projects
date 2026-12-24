import { Wrap } from "@/components/Chrome";
import { loadEvidence } from "@/lib/data";
import { DataError } from "@/components/ui";
import FindView from "@/components/FindView";
export const metadata = { title: "Find a tool · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  // The advisor needs run records only, not the (large) reviewed artifact text.
  const slim = ev.status === "ok" ? { ...ev.data, runs: ev.data.runs.map((r) => ({ ...r, artifacts: [] })), audit_runs: [] } : null;
  return <Wrap>{ev.status !== "ok" || !slim ? <DataError message={ev.status === "ok" ? "" : ev.message} /> : <FindView data={slim} />}</Wrap>;
}
