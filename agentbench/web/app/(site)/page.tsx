import Link from "next/link";
import AskBox from "@/components/AskBox";
import { Card, DataError } from "@/components/ui";
import { loadEvidence } from "@/lib/data";
import { findings } from "@/lib/findings";
import { toolLabel } from "@/lib/decision";
import { TAX, isBenchmarked } from "@/lib/knowledge";
import { day } from "@/lib/format";

export const metadata = { title: "AgentBench · The right AI for the right job" };

const LEVELS = [["Directly evaluated", "AgentBench ran the tool on a relevant task and graded it with hidden tests. Sample size and limits are always shown.", "text-green"], ["Capability-based", "Documented by the vendor, with a source link and a date. No invented scores, success rates or rankings.", "text-blue"], ["More evidence needed", "Required facts are unknown. We show what we understand and what would settle it, instead of guessing.", "text-amber"]] as const;
const CATS = ["coding", "data_analysis", "research", "writing", "document_analysis", "presentations", "automation"] as const;

export default function Home() {
  const ev = loadEvidence();
  const d = ev.status === "ok" ? ev.data : null;
  const fi = d && d.runs.length ? findings(d) : null;
  return (
    <>
      <section className="bg-ground"><div className="mx-auto max-w-[860px] px-4 pb-12 pt-12 sm:px-8 sm:pt-16">
        <h1 className="text-[38px] font-medium leading-[1.1] text-ink sm:text-[54px]">The right AI for the right job.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">Find the best AI tools for your work, with recommendations grounded in real evaluations, documented capabilities and your specific needs.</p>
        <div className="mt-6"><AskBox big /></div>
        <p className="mt-5 text-sm"><Link className="text-blue underline" href="/tools/">Explore tools</Link> · <Link className="text-blue underline" href="/compare/">See the evaluations</Link></p>
      </div></section>

      <section className="border-y border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">Every recommendation says what it rests on</h2>
        <ol className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">{LEVELS.map(([t, c, tone], i) => <li key={t} className="border-t-2 border-ink pt-3"><div className={`font-mono text-xs ${tone}`}>Level {i + 1}</div><h3 className="font-semibold text-ink">{t}</h3><p className="mt-1 text-[15px] text-muted">{c}</p></li>)}</ol>
        <p className="mt-4 max-w-3xl text-sm text-muted">One answer can mix levels. They describe where a claim comes from; they are not probabilities or quality scores.</p>
      </div></section>

      <section className="bg-ground"><div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">Browse by kind of work</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-muted">Only coding and data tasks have direct benchmarks so far. The rest are answered from documented capabilities.</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{CATS.map((c) => { const cat = TAX.task_categories.find((x) => x.id === c)!; const bench = isBenchmarked(c);
          return <li key={c}><Link href={`/tools/?category=${c}`} className="block h-full rounded-md border border-line bg-surface p-4 hover:border-ink"><div className="font-medium text-ink">{cat.label}</div><div className={`mt-1 text-xs ${bench ? "text-green" : "text-muted"}`}>{bench ? "Has benchmarks" : "Capability-based"}</div></Link></li>; })}</ul>
      </div></section>

      <section className="border-t border-line bg-ground"><div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">What has been evaluated so far</h2>
        {ev.status !== "ok" ? <div className="mt-4"><DataError message={ev.message} /></div> : fi ? <>
          <p className="mt-2 max-w-2xl text-[15px] text-muted">The first domain was coding. {d!.counts.runs_executed} graded runs by {fi.configs.length} coding agents on {fi.rows.length} tasks, {fi.repeats} repeats each. Last run {d!.last_run_at ? day(d!.last_run_at) : "—"}. Preliminary evidence for these tasks, not a ranking.</p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">{fi.configs.map((c) => { const t = fi.totals[c]; return <Card key={c} className="p-5"><div className="text-lg font-semibold text-ink">{toolLabel(d!.configs.find((x) => x.config_id === c), c)}</div>
            <p className="num mt-1 text-[15px]">Passed {t.pass} of {t.n} graded runs · median {t.medTime != null ? `${t.medTime.toFixed(0)} s` : "—"} per run</p></Card>; })}</div>
          <p className="mt-5 text-sm"><Link className="text-blue underline" href="/case-study/#evidence">What the benchmark revealed</Link> · <Link className="text-blue underline" href="/compare/">Compare the tools</Link> · <Link className="text-blue underline" href="/lab/">Inspect the evidence</Link></p></> :
          <p className="mt-2 max-w-2xl text-[15px] text-muted">No agent has been evaluated yet, so there is nothing to recommend from directly. Capability-based answers still work.</p>}
      </div></section>

      <section className="border-t border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-8">
        <p className="max-w-3xl text-[16px] leading-relaxed">AgentBench began as a comparison of two coding agents and grew into an advisor for any kind of work. Where it has no evidence it says so, and lets you <Link className="text-blue underline" href="/request-evaluation/">request an evaluation</Link>. <Link className="text-blue underline" href="/case-study/">Read the product case study</Link>.</p>
      </div></section>
    </>
  );
}
