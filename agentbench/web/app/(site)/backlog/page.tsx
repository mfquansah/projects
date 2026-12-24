import { Wrap } from "@/components/Chrome";
import BacklogView from "@/components/BacklogView";
export const metadata = { title: "Backlog · AgentBench" };
export default function Page() {
  return (<Wrap><div className="space-y-6"><div><h1 className="text-[28px] font-medium text-ink">Evaluation backlog</h1><p className="mt-1 max-w-prose text-muted">Explicit, editable prioritization of evaluation requests, with the reasoning visible.</p></div><BacklogView /></div></Wrap>);
}
