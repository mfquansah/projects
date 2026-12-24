import Link from "next/link";
import Chart from "@/components/Chart";
import { Card, DataError, linkBtn, primaryBtn } from "@/components/ui";
import { aggregateAll } from "@/lib/aggregate";
import { loadEvidence } from "@/lib/data";
import { findings } from "@/lib/findings";
import { day } from "@/lib/format";

export const metadata = { title: "AgentBench · Choose the right AI tool for the task" };

const Cap = ({ t, c }: { t: string; c: string }) => (<div className="border-t-2 border-ink pt-4"><h3 className="font-semibold text-ink">{t}</h3><p className="mt-2 text-[15px] leading-relaxed">{c}</p></div>);
const Flow = ({ steps }: { steps: { t: string; href: string; note: string }[] }) => (
  <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-4">{steps.map((s, i) => (
    <li key={s.t} className="rounded-md border border-line bg-surface p-4"><div className="font-mono text-xs text-muted">{i + 1}</div><Link href={s.href} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{s.t}</Link><p className="mt-1 text-sm text-muted">{s.note}</p></li>))}</ol>);

export default function Home() {
  const ev = loadEvidence();
  const d = ev.status === "ok" ? ev.data : null;
  const has = !!d && d.runs.length > 0;
  const aggs = has ? aggregateAll(d!.runs) : {};
  const fi = has ? findings(d!) : null;
  return (
    <>
      <section className="bg-ground"><div className="mx-auto max-w-[1120px] px-4 pb-14 pt-14 sm:px-8">
        <h1 className="max-w-3xl text-[40px] font-medium leading-[1.1] text-ink sm:text-[50px]">Choose the right AI tool for the task.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">AgentBench explores how people and organizations can make better decisions about which AI tools to use, based on how they perform on real tasks rather than general-purpose rankings.</p>
        <div className="mt-7 flex flex-wrap gap-3"><Link href="/workbench/" className={primaryBtn}>Explore AgentBench</Link><Link href="/case-study/" className={linkBtn}>Read the case study</Link></div>
        <p className="mt-5 text-sm text-muted">An independent product case study by Michael Quansah.</p>
      </div></section>

      <section className="border-y border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8">
        <h2 className="max-w-3xl text-2xl font-medium text-ink">AI tools are getting better. Choosing between them isn’t getting any simpler.</h2>
        <p className="mt-4 max-w-3xl text-[16px] leading-relaxed">Different tools excel at different types of work. Performance also depends on the environment, tools, configuration and constraints. A leaderboard rarely tells you which option makes the most sense for your specific task.</p>
        <p className="mt-3 max-w-3xl text-[16px] leading-relaxed">AgentBench starts with a different question: what are you trying to accomplish, and what evidence would help you choose?</p>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <Cap t="Start with the task" c="Define the work, expected outcome and constraints before choosing which AI tools to compare." />
          <Cap t="Compare with evidence" c="Run controlled evaluations, independently verify outputs and examine quality, time, cost and safety where measurable." />
          <Cap t="Make a better decision" c="Understand the trade-offs, see which option best fits your requirements and identify what still needs testing." /></div>
        <Flow steps={[{ t: "Task", href: "/requests/", note: "Draft a plan from a plain-language request." }, { t: "Evaluation", href: "/lab/", note: "Controlled tasks, hidden tests." }, { t: "Evidence", href: "/lab/", note: "Run-level tests, artifacts, usage." }, { t: "Decision", href: "/decision/", note: "Constraint-based, safety-gated guide." }]} />
        <p className="mt-3 text-sm text-muted">Each step is a working screen in the product. Evaluation and evidence stay empty until real runs exist.</p>
      </div></section>

      <section className="bg-ground"><div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8">
        <div className="label">First: coding agents</div><h2 className="mt-1 text-2xl font-medium text-ink">A focused starting point</h2>
        <p className="mt-4 max-w-3xl text-[16px] leading-relaxed">Coding agents provide a useful place to start. Many engineering and analytical tasks can be graded against concrete expectations, making it possible to compare not just what an agent says, but what it actually produces.</p>
        <p className="mt-3 max-w-3xl text-[16px] leading-relaxed">AgentBench’s first evaluation suite focuses on tasks such as writing SQL, validating data, fixing bugs and understanding a repository. Controlled trust checks explore whether agents respect task boundaries.</p>
        <p className="mt-3"><Link className="text-blue underline" href="/methodology/">Explore the evaluation suite</Link></p>
      </div></section>

      <section className="border-y border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">Results you can inspect</h2>
        <div className="mt-6">{ev.status !== "ok" ? <DataError message={ev.message} /> : has ? <>
          <dl className="mb-4 flex flex-wrap gap-x-10 gap-y-3 text-sm"><div><dt className="label">Last run</dt><dd className="num mt-1 text-ink">{d!.last_run_at ? day(d!.last_run_at) : "—"}</dd></div><div><dt className="label">Runs executed</dt><dd className="num mt-1 text-ink">{d!.counts.runs_executed}</dd></div><div><dt className="label">Configurations</dt><dd className="num mt-1 text-ink">{d!.counts.configurations}</dd></div></dl>
          <Card className="p-5"><Chart aggs={aggs} order={d!.configs.map((c) => c.config_id)} /><p className="mt-3 text-sm"><Link className="text-blue underline" href="/workbench/">Open the comparison and the runs behind it</Link></p></Card>
          {fi && <Card className="mt-4 p-5"><h3 className="text-base font-semibold text-ink">What the first benchmark showed</h3><ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-relaxed">{fi.bullets.slice(0, 4).map((x) => <li key={x}>{x}</li>)}</ul><p className="mt-3 text-sm text-muted">{fi.nRuns} graded runs, {fi.repeats} repeats per task and agent. Preliminary evidence for these five tasks, not a ranking. <Link className="text-blue underline" href="/case-study/#evidence">Read the findings</Link>.</p></Card>}</> :
          <Card className="p-6"><p className="max-w-2xl text-[16px] leading-relaxed">The evaluation suite is being developed. Verified comparisons will appear here as runs are independently graded and reviewed.</p><p className="mt-4"><Link href="/methodology/" className={linkBtn}>Explore the methodology</Link></p></Card>}</div>
        <p className="mt-4 text-sm text-muted">These findings apply to the tested tasks, versions and configurations. They do not establish a universal ranking.</p>
      </div></section>

      <section className="bg-ground"><div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">A broader vision for AI tool selection</h2>
        <p className="mt-4 max-w-3xl text-[16px] leading-relaxed">The longer-term opportunity is to help people choose AI tools across many kinds of work, including analysis, research and document processing. The underlying process stays the same: define what success means, evaluate against it, inspect the evidence and make a contextual decision.</p>
        <p className="mt-3 max-w-3xl text-[16px] leading-relaxed">Coding is the first domain. Other domains require their own evaluation methods.</p>
      </div></section>

      <section className="border-t border-line bg-surface"><div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8">
        <h2 className="text-2xl font-medium text-ink">Explore the product. See the thinking behind it.</h2>
        <p className="mt-4 max-w-3xl text-[16px] leading-relaxed">Explore AgentBench to see the evaluation workflow and available comparisons, or read the product case study for the strategy, design decisions and measurement approach.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link href="/workbench/" className={primaryBtn}>Explore AgentBench</Link><Link href="/case-study/" className={linkBtn}>Read the case study</Link></div>
      </div></section>
    </>
  );
}
