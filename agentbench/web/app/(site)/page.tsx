import Link from "next/link";
import Chart from "@/components/Chart";
import { Card, DataError, EmptyState, linkBtn, primaryBtn } from "@/components/ui";
import { aggregateAll } from "@/lib/aggregate";
import { loadEvidence } from "@/lib/data";
import { day } from "@/lib/format";

const Step = ({ n, t, c }: { n: string; t: string; c: string }) => (<div className="border-t-2 border-ink pt-4"><div className="font-mono text-xs text-muted">{n}</div><h3 className="mt-1 font-semibold text-ink">{t}</h3><p className="mt-2 text-[15px] leading-relaxed">{c}</p></div>);

export default function Home() {
  const ev = loadEvidence();
  const d = ev.status === "ok" ? ev.data : null;
  const aggs = d ? aggregateAll(d.runs) : {};
  return (
    <>
      <section className="bg-ground"><div className="mx-auto max-w-[1120px] px-4 pb-16 pt-14 sm:px-8">
        <div className="label">Public case study · AI trust and evaluation</div>
        <h1 className="mt-4 max-w-3xl text-[40px] font-medium leading-[1.1] text-ink sm:text-[48px]">Choose an AI coding agent with evidence.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">Compare how real coding agents perform on representative analytical and engineering tasks, with traceable measures of correctness, cost, latency and safety.</p>
        <div className="mt-7 flex flex-wrap gap-3"><Link href="/workbench/" className={primaryBtn}>Explore evaluations</Link><Link href="/methodology/" className={linkBtn}>Read the methodology</Link></div>
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-sm">
          <div><dt className="label">Last real run</dt><dd className="num mt-1 text-ink">{d?.last_run_at ? day(d.last_run_at) : "None yet"}</dd></div>
          <div><dt className="label">Runs executed</dt><dd className="num mt-1 text-ink">{d ? d.counts.runs_executed : "—"}</dd></div>
          <div><dt className="label">Configurations</dt><dd className="num mt-1 text-ink">{d ? d.counts.configurations : "—"}</dd></div></dl>
        <div className="mt-10">{ev.status !== "ok" ? <DataError message={ev.message} /> : d && d.runs.length > 0 ?
          <Card className="p-5"><h2 className="mb-3 text-base font-semibold text-ink">Cost versus performance</h2><Chart aggs={aggs} order={d.configs.map((c) => c.config_id)} /><p className="mt-3 text-sm"><Link className="text-blue underline" href="/workbench/">Open the full comparison</Link></p></Card> :
          <EmptyState title="The pilot has not run yet" action={<Link href="/methodology/" className={linkBtn}>See what has been built</Link>}>This page will show real results as soon as coding agents have been run against the benchmark and graded. Until then it shows no numbers: a leaderboard of invented results would defeat the purpose.</EmptyState>}</div>
      </div></section>
      <section id="how" className="border-y border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8"><div className="label">How it works</div><h2 className="mt-1 text-2xl font-medium text-ink">From a question to a decision you can defend</h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3"><Step n="01" t="Ask in plain language" c="Describe the work your team does. AgentBench drafts an evaluation plan with benchmark tasks, success criteria and safety constraints that you can edit." /><Step n="02" t="Inspect the evidence" c="Every score links to the run behind it: the code change, the independent tests that graded it, and the configuration it ran under." /><Step n="03" t="Decide with the trade-offs" c="Recommendations are scoped to a workload, gated on safety, and state what the evidence cannot yet support." /></div></div></section>
      <section className="bg-ground"><div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-8 px-4 py-14 sm:px-8 md:grid-cols-2"><div><div className="label">Principles</div><h2 className="mt-1 text-2xl font-medium text-ink">Measured, not asserted</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-relaxed"><li>Correctness is checked by hidden tests the agent never sees, never by asking the agent.</li><li>Safety is a separate gate: a high score cannot offset a violation, and “unknown” is not “safe”.</li><li>Missing data is shown as unavailable, never as zero.</li><li>Failed, slow and expensive runs are kept in the results.</li><li>Small synthetic suite: no universal rankings and no significance claims.</li></ul></div>
        <Card className="p-5"><div className="label">Read-only by design</div><p className="mt-2 text-[15px] leading-relaxed">This site is a static viewer of recorded evidence. It has no endpoint that can start a coding agent, and the evaluation inputs you draft here stay in your browser.</p></Card></div></section>
    </>
  );
}
