import Link from "next/link";
import AskBox from "@/components/AskBox";
import { Card, DataError } from "@/components/ui";
import { loadEvidence } from "@/lib/data";
import { findings } from "@/lib/findings";
import { toolLabel } from "@/lib/decision";
import { TASKS } from "@/lib/tasks";
import { day } from "@/lib/format";

export const metadata = { title: "AgentBench · Which AI tool should you use?" };

const STEPS = [["Describe your task", "In your own words. Say what matters most if you like."], ["We match it to real evaluations", "Tools were run on controlled tasks and graded by hidden tests."], ["Get a recommendation, or an honest “not enough evidence”", "With the trade-offs and the records behind it."]];

export default function Home() {
  const ev = loadEvidence();
  const d = ev.status === "ok" ? ev.data : null;
  const fi = d && d.runs.length ? findings(d) : null;
  return (
    <>
      <section className="bg-ground"><div className="mx-auto max-w-[860px] px-4 pb-12 pt-12 sm:px-8 sm:pt-16">
        <h1 className="text-[38px] font-medium leading-[1.1] text-ink sm:text-[52px]">Which AI tool should you use?</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">Describe what you’re working on and what matters to you. AgentBench uses real evaluations to help you choose.</p>
        <div className="mt-6"><AskBox big /></div>
        <p className="mt-5 text-sm"><Link className="text-blue underline" href="/compare/">Explore benchmark results</Link></p>
      </div></section>

      <section className="border-y border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-8">
        <h2 className="sr-only">How it works</h2>
        <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">{STEPS.map(([t, c], i) => <li key={t} className="border-t-2 border-ink pt-3"><div className="font-mono text-xs text-muted">{i + 1}</div><h3 className="font-semibold text-ink">{t}</h3><p className="mt-1 text-[15px] text-muted">{c}</p></li>)}</ol>
      </div></section>

      <section className="bg-ground"><div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">What has been tested so far</h2>
        {ev.status !== "ok" ? <div className="mt-4"><DataError message={ev.message} /></div> : fi ? <>
          <p className="mt-2 max-w-2xl text-[15px] text-muted">{d!.counts.runs_executed} graded runs by {fi.configs.length} coding agents on {fi.rows.length} tasks, {fi.repeats} repeats each. Last run {d!.last_run_at ? day(d!.last_run_at) : "—"}. Preliminary evidence for these tasks, not a ranking.</p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">{fi.configs.map((c) => { const t = fi.totals[c]; return <Card key={c} className="p-5"><div className="text-lg font-semibold text-ink">{toolLabel(d!.configs.find((x) => x.config_id === c), c)}</div>
            <p className="num mt-1 text-[15px]">Passed {t.pass} of {t.n} graded runs · median {t.medTime != null ? `${t.medTime.toFixed(0)} s` : "—"} per run</p></Card>; })}</div>
          <ul className="mt-5 flex flex-wrap gap-2 text-sm" aria-label="Task types tested">{TASKS.map((t) => <li key={t.id}><span className="rounded border border-line bg-surface px-2.5 py-1 text-muted">{t.category}</span></li>)}</ul>
          <p className="mt-5 text-sm"><Link className="text-blue underline" href="/case-study/#evidence">What the benchmark revealed</Link> · <Link className="text-blue underline" href="/compare/">Compare the tools</Link> · <Link className="text-blue underline" href="/lab/">Inspect the evidence</Link></p></> :
          <p className="mt-2 max-w-2xl text-[15px] text-muted">No agent has been evaluated yet, so there is nothing to recommend from. Plans can still be drafted.</p>}
      </div></section>

      <section className="border-t border-line bg-ground"><div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-8">
        <div className="label">Built to scale</div>
        <h2 className="mt-1 text-2xl font-medium text-ink">Two tools today. The same method for any number.</h2>
        <p className="mt-2 max-w-3xl text-[16px] leading-relaxed">AgentBench compares Claude Code and Codex today. The method is not tied to them: the same four checks and the same hidden-test grading extend to more tools, more tasks and different settings, such as a team’s own codebase or an organization’s requirements.</p>
      </div></section>

      <section className="border-t border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-8">
        <p className="max-w-3xl text-[16px] leading-relaxed">Coding is the first domain, because its results can be tested independently. The goal is evidence-based AI adoption: for individuals choosing a tool, and for organizations deciding what to introduce and scale. <Link className="text-blue underline" href="/case-study/">Read the product case study</Link>.</p>
      </div></section>
    </>
  );
}
