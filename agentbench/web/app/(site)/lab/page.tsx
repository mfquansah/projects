import { loadEvidence } from "@/lib/data";
import { Wrap } from "@/components/Chrome";
import { DataError } from "@/components/ui";
import LabView from "@/components/LabView";
export const metadata = { title: "Evaluation Lab · AgentBench" };
export default function Page() {
  const ev = loadEvidence();
  return (<Wrap><div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Evaluation Lab</h1><p className="mt-1 max-w-prose text-muted">Inspect one run: independent tests, observed facts, configuration and published artifacts.</p></div>
    {ev.status !== "ok" ? <DataError message={ev.message} /> : <LabView data={ev.data} />}</div></Wrap>);
}
