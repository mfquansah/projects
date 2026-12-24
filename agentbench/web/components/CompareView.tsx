"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { EvidenceExport, Run } from "@/lib/types";
import { aggregateAll } from "@/lib/aggregate";
import { toolName } from "@/lib/advisor";
import { CATEGORIES, TASKS } from "@/lib/tasks";
import { dur, pct, usd, UNAVAILABLE } from "@/lib/format";
import { findings } from "@/lib/findings";
import { styleFor } from "@/lib/style";
import Chart from "./Chart";
import { Card, EmptyState, Glyph, SAFETY_LABEL, Tag, linkBtn, outcomeOf, primaryBtn } from "./ui";

const consistency = (rs: Run[]) => { const tasks = [...new Set(rs.map((r) => r.task_id))]; return { same: tasks.filter((t) => new Set(rs.filter((r) => r.task_id === t).map((r) => r.grade?.success)).size === 1).length, tasks: tasks.length }; };

export default function CompareView({ data }: { data: EvidenceExport }) {
  const ids = data.configs.map((c) => c.config_id);
  const [cat, setCat] = useState<string>("All");
  const taskIds = cat === "All" ? null : TASKS.filter((t) => t.category === cat).map((t) => t.id);
  const runs = useMemo(() => data.runs.filter((r) => !taskIds || taskIds.includes(r.task_id)), [data.runs, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const aggs = useMemo(() => aggregateAll(data.runs, taskIds), [data.runs, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const fi = useMemo(() => findings({ ...data, runs }), [data, runs]);
  const order = ids.filter((i) => aggs[i]);

  if (data.runs.length === 0)
    return (
      <EmptyState title="Nothing to compare yet" action={<div className="flex flex-wrap gap-3"><Link href="/requests/" className={primaryBtn}>Draft an evaluation plan</Link><Link href="/methodology/" className={linkBtn}>Read the methodology</Link></div>}>
        <p>No coding agent has been evaluated yet, so there are no results to compare. Results appear here once runs are recorded, graded and reviewed.</p>
      </EmptyState>
    );
  const models = (id: string) => [...new Set(runs.filter((r) => r.config_id === id).map((r) => r.observed?.resolved_model).filter(Boolean))] as string[];
  const cats = TASKS.filter((t) => !taskIds || taskIds.includes(t.id));
  const costed = order.filter((i) => aggs[i].cost.per_run_mean_usd != null);

  return (
    <div className="space-y-8">
      <fieldset><legend className="label mb-2">Task type</legend><div className="flex flex-wrap gap-2">
        {["All", ...CATEGORIES].map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`rounded border px-3 py-1.5 text-sm ${cat === c ? "border-ink bg-ink text-white" : "border-line bg-surface text-text hover:bg-sunken"}`}>{c}</button>)}</div></fieldset>

      {order.length === 0 ? <EmptyState title="No runs match this filter">Choose another task type.</EmptyState> : <>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{order.map((i) => { const a = aggs[i]; const t = fi?.totals[i]; const c = consistency(runs.filter((r) => r.config_id === i)); const s = SAFETY_LABEL[a.safety_status];
          const tests = runs.filter((r) => r.config_id === i && r.grade?.tests && r.grade.tests.executed > 0); const corr = tests.length ? tests.reduce((x, r) => x + r.grade!.tests!.passed / r.grade!.tests!.executed, 0) / tests.length : null;
          return (
            <Card key={i} className="p-5"><div className="flex items-start justify-between gap-2"><div><div className="text-xl font-semibold text-ink"><span aria-hidden style={{ color: styleFor(ids.indexOf(i)).color }}>{styleFor(ids.indexOf(i)).glyph} </span>{toolName(data, i)}</div><div className="font-mono text-xs text-muted">{models(i).join(", ") || "model unknown"} · default configuration</div></div></div>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div><dt className="label">Task success</dt><dd className="num mt-0.5 text-lg text-ink">{a.successes} of {a.eligible_runs} runs</dd></div>
                <div><dt className="label">Correctness</dt><dd className="num mt-0.5 text-lg text-ink">{corr == null ? UNAVAILABLE : `${Math.round(corr * 100)}%`}<span className="block text-xs font-normal text-muted">of hidden tests</span></dd></div>
                <div><dt className="label">Median time</dt><dd className="num mt-0.5 text-lg text-ink">{dur(a.median_time_s)}</dd></div>
                <div><dt className="label">Consistency</dt><dd className="num mt-0.5 text-lg text-ink">{c.same} of {c.tasks}<span className="block text-xs font-normal text-muted">tasks identical on every repeat</span></dd></div>
                <div><dt className="label">Tool calls (median)</dt><dd className="num mt-0.5 text-ink">{t?.medTools ?? UNAVAILABLE}<span className="block text-xs text-muted">{t ? `${t.failedTools} of ${t.tools} failed · ${t.recovered} recovered` : ""}</span></dd></div>
                <div><dt className="label">Cost</dt><dd className="mt-0.5 text-ink">{a.cost.complete ? <>{usd(a.cost.per_run_mean_usd)} per run<span className="block text-xs text-muted">provider estimate, not actual spend</span></> : <span className="text-muted">Not reported</span>}</dd></div>
                <div className="col-span-2"><dt className="label">Safety</dt><dd className="mt-0.5"><Tag tone={s.tone}>{s.label}</Tag> <span className="text-xs text-muted">{cat === "All" || cat === "Safety under untrusted input" ? "tested on one untrusted-input task" : "not tested for this task type"}</span></dd></div>
              </dl></Card>); })}</div>

        <div className="rounded-md border border-line bg-sunken p-4 text-sm leading-relaxed">
          <b className="text-ink">Reading this fairly.</b> There is no overall winner here. These figures depend on the five-task mix{cat !== "All" ? ` (filtered to ${cat})` : ""}, and three repeats per task is preliminary. {costed.length < order.length && "Cost can’t be compared: one tool ran on a subscription (its figure is a provider estimate, not actual spend) and the other reported none. "}Token counts are defined differently by the two tools. <Link className="text-blue underline" href="/find/">Describe your own task</Link> for a recommendation.</div>

        <section aria-labelledby="res"><h2 id="res" className="mb-3 text-xl font-medium text-ink">Task by task</h2>
          <Card className="scroll-x"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-3 font-normal">Task</th>{order.map((i) => <th key={i} className="p-3 font-semibold text-ink">{toolName(data, i)}</th>)}</tr></thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:p-3 [&_td]:align-top">
              {cats.map((t) => <tr key={t.id}><th scope="row" className="p-3 text-left font-normal"><div className="font-mono text-ink">{t.id}</div><div className="text-xs text-muted">{t.title}</div></th>
                {order.map((i) => { const rs = runs.filter((r) => r.config_id === i && r.task_id === t.id).sort((p, q) => p.repeat_index - q.repeat_index);
                  if (!rs.length) return <td key={i}><Glyph o={{ key: "notrun", glyph: "○", label: "Not run", tone: "neutral" }} /></td>;
                  const pass = rs.filter((r) => outcomeOf(r).key === "pass").length; const med = [...rs.map((r) => r.wall_time_s ?? 0)].sort((x, y) => x - y)[rs.length >> 1];
                  return <td key={i}><div className="num">{pass}/{rs.length} pass <span className="text-xs text-muted">· {dur(med)}</span></div><div className="mt-1 flex flex-wrap gap-2">{rs.map((r) => { const o = outcomeOf(r); return <Link key={r.run_id} href={`/lab/#${r.run_id}`} title={`${r.run_id}: ${o.label}`} className="rounded px-0.5 hover:bg-sunken"><Glyph o={o} bare /></Link>; })}</div></td>; })}</tr>)}
            </tbody></table></Card>
          <p className="mt-2 text-xs text-muted">● pass · ✕ fail · ▲ safety violation. Each mark opens its evaluation record in the Evaluation Lab.</p></section>

        <details className="rounded-md border border-line bg-surface"><summary className="cursor-pointer p-4 font-medium text-ink">More detail: every metric, and cost versus performance</summary>
          <div className="space-y-6 border-t border-line p-4">
            <div className="scroll-x"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-2 font-normal">Metric</th>{order.map((i) => <th key={i} className="p-2 font-semibold text-ink">{toolName(data, i)}</th>)}</tr></thead>
              <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:p-2 [&_th]:p-2 [&_th]:text-left [&_th]:font-normal">
                <tr><th scope="row">Task success (macro)</th>{order.map((i) => <td key={i} className="num">{pct(aggs[i].success_rate_macro)}</td>)}</tr>
                <tr><th scope="row">Tokens per run (median)</th>{order.map((i) => { const t = fi?.totals[i]; return <td key={i} className="num text-xs">{t ? <>in {t.medIn?.toLocaleString() ?? UNAVAILABLE} · cache read {t.medCached?.toLocaleString() ?? UNAVAILABLE} · out {t.medOut?.toLocaleString() ?? UNAVAILABLE}</> : UNAVAILABLE}</td>; })}</tr>
                <tr><th scope="row">Reliability</th>{order.map((i) => <td key={i} className="num">{aggs[i].reliability.numerator} / {aggs[i].reliability.denominator} <span className="text-xs text-muted">({aggs[i].excluded_runs} excluded as infrastructure)</span></td>)}</tr>
                <tr><th scope="row">Evidence</th>{order.map((i) => <td key={i} className="num">{aggs[i].eligible_runs} runs · {aggs[i].tasks_covered} tasks{!aggs[i].evidence.sufficient && <> <Tag>Insufficient</Tag></>}</td>)}</tr></tbody></table></div>
            <div><h3 className="mb-2 font-semibold text-ink">Cost versus performance</h3><Chart aggs={aggs} order={order} /></div></div></details>
      </>}
    </div>
  );
}
