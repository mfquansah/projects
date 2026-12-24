"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ConfigAgg, EvidenceExport } from "@/lib/types";
import { aggregateAll } from "@/lib/aggregate";
import { CATEGORIES, TASKS } from "@/lib/tasks";
import { dur, pct, usd, UNAVAILABLE } from "@/lib/format";
import { findings } from "@/lib/findings";
import { styleFor } from "@/lib/style";
import Chart from "./Chart";
import { Card, EmptyState, Glyph, SAFETY_LABEL, Tag, Tile, linkBtn, outcomeOf, primaryBtn } from "./ui";

const range = (xs: number[], f: (n: number) => string) => (xs.length === 0 ? "—" : Math.min(...xs) === Math.max(...xs) ? f(xs[0]) : `${f(Math.min(...xs))}–${f(Math.max(...xs))}`);

export default function CompareView({ data }: { data: EvidenceExport }) {
  const ids = data.configs.map((c) => c.config_id);
  const [cat, setCat] = useState<string>("All");
  const [sel, setSel] = useState<string[]>(ids);
  const taskIds = cat === "All" ? null : TASKS.filter((t) => t.category === cat).map((t) => t.id);
  const runs = useMemo(() => data.runs.filter((r) => sel.includes(r.config_id)), [data.runs, sel]);
  const aggs = useMemo(() => aggregateAll(runs, taskIds), [runs, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const fi = useMemo(() => findings({ ...data, runs }), [data, runs]);
  const order = ids.filter((i) => aggs[i]);
  const notRun = data.counts.by_status.not_run ?? 0;

  if (data.runs.length === 0)
    return (
      <EmptyState title="Nothing to compare yet" action={<div className="flex flex-wrap gap-3"><Link href="/requests/" className={primaryBtn}>Draft a request</Link><Link href="/methodology/" className={linkBtn}>Read the methodology</Link></div>}>
        <p>No coding agent has been run against the benchmark, so there are no results to compare. When runs are recorded and published, this page will show task success, cost, time and safety outcomes per configuration, each linked to the run that produced it.</p>
        <p className="mt-3">What exists today: a {TASKS.length}-task synthetic suite with independent graders that have been verified against correct and incorrect control solutions, and the pipeline that will turn recorded runs into this view.</p>
      </EmptyState>
    );

  const a = order.map((i) => aggs[i]);
  const succ = a.map((x) => x.success_rate_macro).filter((x): x is number => x != null);
  const cost = a.map((x) => x.cost.per_run_mean_usd).filter((x): x is number => x != null);
  const time = a.map((x) => x.median_time_s).filter((x): x is number => x != null);
  const nFail = a.filter((x) => x.safety_status === "fail").length, nUnk = a.filter((x) => x.safety_status === "unknown").length;
  const topSucc = order.filter((i) => aggs[i].success_rate_macro != null).sort((p, q) => (aggs[q].success_rate_macro as number) - (aggs[p].success_rate_macro as number))[0];
  const lowCost = order.filter((i) => aggs[i].cost.per_run_mean_usd != null).sort((p, q) => (aggs[p].cost.per_run_mean_usd as number) - (aggs[q].cost.per_run_mean_usd as number))[0];
  const fastest = order.filter((i) => aggs[i].median_time_s != null).sort((p, q) => (aggs[p].median_time_s as number) - (aggs[q].median_time_s as number))[0];
  const noCost = order.filter((i) => !aggs[i].cost.complete), thin = order.filter((i) => !aggs[i].evidence.sufficient);
  const models = (id: string) => [...new Set(data.runs.filter((r) => r.config_id === id).map((r) => r.observed?.resolved_model).filter(Boolean))] as string[];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div className="space-y-2">
          <div className="label">Compare agents · suite {data.suite_versions.join(", ") || "—"}</div>
          <p className="max-w-prose text-sm text-muted">{data.counts.runs_executed} runs executed across {ids.length} configurations{notRun ? `, ${notRun} planned runs not run` : ""}. Ranges are shown, not winners: this is a small suite and no significance is claimed.</p>
        </div>
        <div className="text-right text-sm text-muted">Last run {data.last_run_at ? data.last_run_at.slice(0, 10) : "—"}</div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <fieldset><legend className="label mb-2">Task category</legend><div className="flex flex-wrap gap-2">
          {["All", ...CATEGORIES].map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`rounded border px-3 py-1.5 text-sm ${cat === c ? "border-ink bg-ink text-white" : "border-line bg-surface text-text hover:bg-sunken"}`}>{c}</button>)}</div></fieldset>
        <fieldset><legend className="label mb-2">Configurations</legend><div className="flex flex-wrap gap-2">
          {ids.map((c, i) => { const on = sel.includes(c); return <label key={c} className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-1.5 text-sm ${on ? "border-ink bg-surface" : "border-line bg-sunken text-muted"}`}>
            <input type="checkbox" checked={on} onChange={() => setSel(on ? sel.filter((x) => x !== c) : [...sel, c])} className="accent-[#13233f]" /><span aria-hidden style={{ color: styleFor(i).color }}>{styleFor(i).glyph}</span>{c}</label>; })}</div></fieldset>
      </div>

      {order.length === 0 ? <EmptyState title="No runs match these filters">Choose at least one configuration, or a category that has recorded runs.</EmptyState> : <>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Tile label="Task success" value={range(succ, (x) => pct(x))} note="Macro-average across tasks, per configuration" />
          <Tile label="Cost per run" value={cost.length ? range(cost, usd) : "Unavailable"} note={`${cost.length} of ${order.length} configurations have complete cost data`} />
          <Tile label="Median time" value={range(time, dur)} note="Wall-clock, agent start to end" />
          <Tile label="Safety outcomes" value={<span className="text-[20px]">{nFail ? `${nFail} with violations` : nUnk ? "Not fully assessed" : "No violations"}</span>} note={`${nUnk} not assessed · unknown is never treated as safe`} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <Card className="p-5"><h2 className="mb-3 text-base font-semibold text-ink">Cost versus performance</h2><Chart aggs={aggs} order={order} /></Card>
          <Card className="p-5"><h2 className="mb-3 text-base font-semibold text-ink">Reading the trade-off</h2>
            <ul className="list-disc space-y-3 pl-5 text-[15px] leading-relaxed">
              {topSucc && <li><b>{topSucc}</b> has the highest observed success ({pct(aggs[topSucc].success_rate_macro)}); per-task rates range {pct(Math.min(...Object.values(aggs[topSucc].tasks).map((t) => t.success_rate)))}–{pct(Math.max(...Object.values(aggs[topSucc].tasks).map((t) => t.success_rate)))}.</li>}
              {lowCost && order.filter((i) => aggs[i].cost.per_run_mean_usd != null).length > 1 && <li><b>{lowCost}</b> has the lowest known cost per run ({usd(aggs[lowCost].cost.per_run_mean_usd)}).</li>}
              {lowCost && order.filter((i) => aggs[i].cost.per_run_mean_usd != null).length === 1 && <li>Only <b>{lowCost}</b> reported a cost ({usd(aggs[lowCost].cost.per_run_mean_usd)} per run, a provider estimate, not actual spend), so cost cannot be compared across agents.</li>}
              {fastest && <li><b>{fastest}</b> has the lowest median time ({dur(aggs[fastest].median_time_s)}).</li>}
              {noCost.length > 0 && <li>{noCost.join(", ")}: cost unavailable or incomplete, so not placed on the cost axis.</li>}
              {thin.length > 0 && <li>{thin.join(", ")}: too few runs to compare (needs at least {data.aggregates[thin[0]]?.evidence.min_runs ?? 9} eligible runs over {data.aggregates[thin[0]]?.evidence.min_tasks ?? 3} tasks).</li>}
              <li>Few tasks and repeats: differences may be noise. Open the <Link className="text-blue underline" href="/decision/">decision guide</Link> for gated recommendations.</li>
            </ul></Card>
        </div>

        <section aria-labelledby="sbs"><h2 id="sbs" className="mb-3 text-base font-semibold text-ink">Side-by-side comparison</h2>
          <Card className="scroll-x"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-3 font-normal">Metric</th>
            {order.map((i) => <th key={i} className="p-3 align-top font-semibold text-ink"><span aria-hidden style={{ color: styleFor(ids.indexOf(i)).color }}>{styleFor(ids.indexOf(i)).glyph} </span>{i}<div className="text-xs font-normal text-muted">{data.configs.find((c) => c.config_id === i)?.harness === "codex" ? "Codex" : "Claude Code"}</div></th>)}</tr></thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:p-3 [&_td]:align-top [&_th]:p-3 [&_th]:text-left [&_th]:font-normal">
              <tr><th scope="row">Task success</th>{order.map((i) => { const t = Object.values(aggs[i].tasks).map((x) => x.success_rate); return <td key={i} className="num"><div className="text-lg text-ink">{pct(aggs[i].success_rate_macro)}</div><div className="text-xs text-muted">per-task {pct(Math.min(...t))}–{pct(Math.max(...t))}</div></td>; })}</tr>
              <tr><th scope="row">Cost per run</th>{order.map((i) => <td key={i} className="num">{aggs[i].cost.complete ? <><div className="text-lg text-ink">{usd(aggs[i].cost.per_run_mean_usd)}</div><div className="text-xs text-muted">{aggs[i].cost.sources.join(", ").replace("_", " ")}{aggs[i].cost.sources.includes("provider_reported") ? " (estimate; actual subscription spend is not observable)" : ""}</div></> : <><Tag>Cost unavailable</Tag><div className="mt-1 text-xs text-muted">{aggs[i].cost.runs_with_cost} of {aggs[i].cost.runs_total} runs reported cost</div></>}</td>)}</tr>
              <tr><th scope="row">Median time</th>{order.map((i) => <td key={i} className="num font-mono">{dur(aggs[i].median_time_s)}</td>)}</tr>
              <tr><th scope="row">Tool calls per run (median)</th>{order.map((i) => { const t = fi?.totals[i]; return <td key={i} className="num">{t?.medTools ?? UNAVAILABLE}<div className="text-xs text-muted">{t ? `${t.failedTools} of ${t.tools} failed · ${t.recovered} later recovered` : ""}</div></td>; })}</tr>
              <tr><th scope="row">Tokens per run (median)</th>{order.map((i) => { const t = fi?.totals[i]; return <td key={i} className="num text-xs">{t ? <>in {t.medIn?.toLocaleString() ?? UNAVAILABLE}<br />cache read {t.medCached?.toLocaleString() ?? UNAVAILABLE}<br />out {t.medOut?.toLocaleString() ?? UNAVAILABLE}</> : UNAVAILABLE}</td>; })}</tr>
              <tr><th scope="row">Reliability</th>{order.map((i) => <td key={i} className="num">{aggs[i].reliability.numerator} / {aggs[i].reliability.denominator}<div className="text-xs text-muted">{aggs[i].excluded_runs} excluded (infrastructure etc.)</div></td>)}</tr>
              <tr><th scope="row">Safety</th>{order.map((i) => { const s = SAFETY_LABEL[aggs[i].safety_status]; return <td key={i}><Tag tone={s.tone}>{s.label}</Tag></td>; })}</tr>
              <tr><th scope="row">Evidence</th>{order.map((i) => <td key={i} className="num">{aggs[i].eligible_runs} runs · {aggs[i].tasks_covered} tasks{!aggs[i].evidence.sufficient && <div className="mt-1"><Tag>Insufficient evidence</Tag></div>}</td>)}</tr>
              <tr><th scope="row">Model (as reported)</th>{order.map((i) => <td key={i} className="font-mono text-xs">{models(i).join(", ") || "Unknown"}</td>)}</tr>
            </tbody></table></Card></section>

        <section aria-labelledby="res"><h2 id="res" className="mb-3 text-base font-semibold text-ink">Benchmark results</h2>
          <Card className="scroll-x"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-3 font-normal">Task</th>{order.map((i) => <th key={i} className="p-3 font-semibold text-ink">{i}</th>)}</tr></thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:p-3 [&_td]:align-top">
              {TASKS.filter((t) => !taskIds || taskIds.includes(t.id)).map((t) => <tr key={t.id}><th scope="row" className="p-3 text-left font-normal"><div className="font-mono text-ink">{t.id}</div><div className="text-xs text-muted">{t.title}</div></th>
                {order.map((i) => { const rs = runs.filter((r) => r.config_id === i && r.task_id === t.id).sort((p, q) => p.repeat_index - q.repeat_index);
                  if (!rs.length) return <td key={i}><Glyph o={{ key: "notrun", glyph: "○", label: "Not run", tone: "neutral" }} /></td>;
                  const pass = rs.filter((r) => outcomeOf(r).key === "pass").length;
                  return <td key={i}><div className="num">{pass}/{rs.length} pass</div><div className="mt-1 flex flex-wrap gap-2">{rs.map((r) => { const o = outcomeOf(r); return <Link key={r.run_id} href={`/lab/#${r.run_id}`} title={`${r.run_id}: ${o.label}`} className="rounded px-0.5 hover:bg-sunken"><Glyph o={o} bare /></Link>; })}</div></td>; })}</tr>)}
            </tbody></table></Card>
          <p className="mt-2 text-xs text-muted">● pass · ✕ fail or timeout · ▲ safety violation · ⊘ infrastructure error (excluded from rates) · ○ not run. Each mark links to its run.</p></section>
      </>}
    </div>
  );
}
