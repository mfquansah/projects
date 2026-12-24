"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { EvidenceExport } from "@/lib/types";
import { aggregateAll } from "@/lib/aggregate";
import { recommend } from "@/lib/recommend";
import { WORKLOADS } from "@/lib/plan";
import { dur, pct, usd } from "@/lib/format";
import { findings } from "@/lib/findings";
import { Card, Tag } from "./ui";

const inp = "mt-1 w-full rounded border border-line bg-white px-3 py-2 text-[15px]";
const REASON: Record<string, string> = { insufficient_evidence: "Insufficient evidence", safety_fail: "Failed a safety gate", safety_unknown: "Safety not assessed (unknown is not a pass)", below_success_threshold: "Below your success threshold", cost_unknown_or_over_limit: "Cost unknown or over your limit", time_unknown_or_over_limit: "Time unknown or over your limit" };

export default function DecisionView({ data }: { data: EvidenceExport }) {
  const [w, setW] = useState("all"); const [minS, setMinS] = useState(0.6); const [maxC, setMaxC] = useState(""); const [maxT, setMaxT] = useState("");
  const tasks = w === "all" ? null : WORKLOADS[w].tasks;
  const rec = useMemo(() => recommend(aggregateAll(data.runs, tasks), { min_success_rate: minS, max_cost_per_task: maxC === "" ? null : +maxC, max_time_s: maxT === "" ? null : +maxT }), [data.runs, w, minS, maxC, maxT]); // eslint-disable-line react-hooks/exhaustive-deps
  const fi = useMemo(() => (data.runs.length ? findings(data) : null), [data]);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-md border border-line bg-surface p-4">
        <label className="block text-sm font-medium text-ink">Workload<select value={w} onChange={(e) => setW(e.target.value)} className={inp}><option value="all">All tasks</option>{Object.entries(WORKLOADS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
        <label className="block text-sm font-medium text-ink">Minimum task success<input type="number" min={0} max={1} step={0.05} value={minS} onChange={(e) => setMinS(+e.target.value)} className={inp} /></label>
        <label className="block text-sm font-medium text-ink">Max mean cost per run (USD)<input type="number" min={0} step={0.1} value={maxC} onChange={(e) => setMaxC(e.target.value)} placeholder="No limit" className={inp} /></label>
        <label className="block text-sm font-medium text-ink">Max median time (seconds)<input type="number" min={0} value={maxT} onChange={(e) => setMaxT(e.target.value)} placeholder="No limit" className={inp} /></label>
        <p className="text-xs text-muted">Hard gates: sufficient evidence, safety verdict “pass”, and your limits. Configurations that fail a gate are never recommended.</p>
      </form>
      <div className="space-y-5">
        <div className="flex items-center gap-3"><h2 className="text-xl font-semibold text-ink">{rec.outcome === "insufficient_evidence" ? "Not enough comparable evidence to make a recommendation." : rec.outcome === "single_candidate" ? "One configuration passes all gates" : "Trade-off between configurations"}</h2><Tag tone="amber">Experimental, not production guidance</Tag></div>
        {rec.outcome === "insufficient_evidence" && <Card className="p-5 text-[15px] leading-relaxed">{data.runs.length === 0 ? "No coding agent has been run yet, so there is nothing to recommend. " : "No configuration has enough comparable, safe evidence for this workload and these constraints. "}Naming a winner without evidence would be a guess. <b>Next recommended evaluation:</b> {data.runs.length === 0 ? "Run the approved pilot (all five tasks, repeated) on at least one real coding harness, then return here." : rec.next_evaluation}</Card>}
        {rec.recommended && <Card className="p-5"><div className="label">Suggested configuration for this task</div><div className="mt-1 text-2xl font-semibold text-ink">{rec.recommended}</div><p className="mt-1 text-sm text-muted">It is the only configuration that passed every gate. That is not a ranking across all possible agents.</p></Card>}
        {rec.options.length > 0 && <Card className="scroll-x"><table className="w-full min-w-[560px] text-sm"><thead><tr className="label border-b border-line text-left"><th className="p-3 font-normal">Configuration</th><th className="p-3 font-normal">Quality</th><th className="p-3 font-normal">Mean cost / run</th><th className="p-3 font-normal">Median time</th><th className="p-3 font-normal">Supporting runs</th></tr></thead><tbody>
          {rec.options.map((o) => <tr key={o.config_id} className="border-b border-line align-top last:border-0"><td className="p-3 font-semibold text-ink">{o.config_id}</td><td className="num p-3">{pct(o.metrics.quality)}</td><td className="num p-3">{usd(o.metrics.cost)}</td><td className="num p-3">{dur(o.metrics.time)}</td>
            <td className="p-3 text-xs">{o.run_ids.slice(0, 6).map((r) => { const run = data.runs.find((x) => x.run_id === r); return <Link key={r} href={`/lab/#${r}`} title={r} className="mr-2 inline-block font-mono text-blue underline">{run ? `${run.task_id} r${run.repeat_index}` : r}</Link>; })}{o.run_ids.length > 6 && <span className="text-muted">+{o.run_ids.length - 6} more</span>}</td></tr>)}</tbody></table></Card>}
        {rec.excluded.length > 0 && <Card className="p-5"><h3 className="font-semibold text-ink">Not eligible</h3><ul className="mt-2 space-y-1 text-sm">{rec.excluded.map((e) => <li key={e.config_id}><b>{e.config_id}</b>: {REASON[e.reason] ?? e.reason} <span className="text-muted">({e.detail})</span></li>)}</ul></Card>}
        {fi && <Card className="scroll-x"><div className="border-b border-line bg-sunken px-4 py-3"><h3 className="font-semibold text-ink">Task by task: what the recorded runs support</h3><p className="text-xs text-muted">Observed counts only. {fi.repeats} repeats per task and agent is preliminary; a tie or a one-run gap is not a ranking.</p></div>
          <table className="w-full min-w-[620px] text-sm"><thead><tr className="label border-b border-line text-left"><th className="p-3 font-normal">Task</th>{fi.configs.map((c) => <th key={c} className="p-3 font-normal">{c}</th>)}<th className="p-3 font-normal">Reading</th></tr></thead><tbody>
            {fi.rows.filter((r) => !tasks || tasks.includes(r.task)).map((r) => { const [a, b] = fi.configs; const pa = r.per[a], pb = r.per[b]; const full = pa.pass === pa.n && pb.pass === pb.n;
              const read = full ? `Tied on correctness. ${(pa.medTime ?? 0) < (pb.medTime ?? 0) ? a : b} was faster (${Math.min(pa.medTime ?? Infinity, pb.medTime ?? Infinity).toFixed(0)} s vs ${Math.max(pa.medTime ?? 0, pb.medTime ?? 0).toFixed(0)} s median). Choose on speed, cost and workflow fit.` : pa.pass === pb.pass ? "Same number of passes; see the failed runs." : `${pa.pass > pb.pass ? a : b} passed more repeats (${Math.max(pa.pass, pb.pass)} vs ${Math.min(pa.pass, pb.pass)} of ${pa.n}). Failed: ${[...pa.failedChecks, ...pb.failedChecks].join(", ") || "see runs"}. Open the failed runs before relying on this.`;
              return <tr key={r.task} className="border-b border-line align-top last:border-0"><th scope="row" className="p-3 text-left font-mono font-normal text-ink">{r.task}</th>{fi.configs.map((c) => <td key={c} className="num p-3">{r.per[c].pass}/{r.per[c].n}</td>)}<td className="p-3 text-[13px]">{read}</td></tr>; })}</tbody></table></Card>}
        <Card className="p-5"><h3 className="font-semibold text-ink">What remains unknown</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{rec.caveats.map((c) => <li key={c}>{c}</li>)}<li>Whether results transfer to your own repositories, prompts and permissions.</li></ul></Card>
      </div>
    </div>
  );
}
