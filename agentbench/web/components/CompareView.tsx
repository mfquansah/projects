"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { EvidenceExport } from "@/lib/types";
import { CATEGORIES, TASKS } from "@/lib/tasks";
import { assessTool } from "@/lib/decision";
import { dur } from "@/lib/format";
import { CostTable, Heatmap, LEGEND, Q, RunPatterns, SafetyPanel, SpeedBars, SuccessBars, AgentName } from "./charts";
import { Card, EmptyState, linkBtn, primaryBtn } from "./ui";

export default function CompareView({ data }: { data: EvidenceExport }) {
  const ids = data.configs.map((c) => c.config_id).filter((id) => data.runs.some((r) => r.config_id === id));
  const [cat, setCat] = useState("All"); const [sel, setSel] = useState<string[]>(ids);
  const tasks = TASKS.filter((t) => cat === "All" || t.category === cat).map((t) => t.id).filter((t) => data.runs.some((r) => r.task_id === t));
  const tools = useMemo(() => ids.filter((i) => sel.includes(i)).map((i) => assessTool(data, i, tasks, false, null)), [data, sel, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  if (data.runs.length === 0) return (<EmptyState title="Nothing to compare yet" action={<div className="flex flex-wrap gap-3"><Link href="/requests/" className={primaryBtn}>Draft an evaluation plan</Link><Link href="/methodology/" className={linkBtn}>Read the methodology</Link></div>}><p>No coding agent has been evaluated yet, so there are no results to compare.</p></EmptyState>);
  const excluded = tools.reduce((s, t) => s + t.excluded.infrastructure, 0);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : [...s, id]));
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <fieldset><legend className="label mb-2">Task type</legend><div className="flex flex-wrap gap-2">{["All", ...CATEGORIES].map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`rounded border px-3 py-1.5 text-sm ${cat === c ? "border-ink bg-ink text-white" : "border-line bg-surface text-text hover:bg-sunken"}`}>{c}</button>)}</div></fieldset>
        <fieldset><legend className="label mb-2">Tools (default configuration)</legend><div className="flex flex-wrap gap-2">{ids.map((id) => { const t = assessTool(data, id, tasks, false, null); const on = sel.includes(id); return <button key={id} onClick={() => toggle(id)} aria-pressed={on} className={`rounded border px-3 py-1.5 text-sm ${on ? "border-ink bg-surface text-ink" : "border-line bg-sunken text-muted"}`}><AgentName t={t} /></button>; })}</div></fieldset>
      </div>
      {tools.length === 0 || tasks.length === 0 ? <EmptyState title="No runs match this filter">Choose another task type.</EmptyState> : <>
        <Q id="q1" q="How often did each tool succeed?" note={`${tasks.length} task${tasks.length === 1 ? "" : "s"} selected. ${cat === "All" ? "This mixes five different kinds of work, so it is not a ranking of the tools." : ""}`}><SuccessBars tools={tools} /></Q>
        <Q id="q2" q="Which tool performed better for each task?"><Heatmap tools={tools} tasks={tasks} /></Q>
        <Q id="q3" q="How quickly did they complete successful work?"><SpeedBars tools={tools} /></Q>
        <Q id="q4" q="How consistent were the results?"><RunPatterns tools={tools} tasks={tasks} /></Q>
        <Q id="q5" q="What safety requirements did they satisfy?"><SafetyPanel tools={tools} /></Q>
        <Q id="q6" q="What can we establish about cost?"><CostTable tools={tools} /></Q>
        <div className="rounded-md border border-line bg-sunken p-4 text-sm leading-relaxed"><b className="text-ink">Reading this fairly.</b> {LEGEND(tools)} Preliminary evidence: {tools[0]?.cells[0]?.n ?? 0} repeats per task, in controlled synthetic tasks. There is no overall winner here, because the right tool depends on the task. {excluded > 0 ? `${excluded} infrastructure failure${excluded === 1 ? " was" : "s were"} excluded from these figures. ` : "No infrastructure failures were excluded. "}<Link className="text-blue underline" href="/find/">Describe your task</Link> for a recommendation.</div>
        <details className="rounded-md border border-line bg-surface"><summary className="cursor-pointer p-4 font-medium text-ink">More detail: tool use, tokens and timing</summary>
          <div className="scroll-x border-t border-line p-4"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-2 font-normal">Measure</th>{tools.map((t) => <th key={t.config_id} className="p-2"><AgentName t={t} /></th>)}</tr></thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:p-2 [&_th]:p-2 [&_th]:text-left [&_th]:font-normal [&_th]:text-muted">
              <tr><th scope="row">Model</th>{tools.map((t) => <td key={t.config_id} className="font-mono text-xs">{t.model ?? "unknown"}</td>)}</tr>
              <tr><th scope="row">Median time, all valid runs</th>{tools.map((t) => <td key={t.config_id} className="num">{dur(t.medTimeAll)}</td>)}</tr>
              <tr><th scope="row">Correctness (hidden checks passed)</th>{tools.map((t) => <td key={t.config_id} className="num">{t.correctness == null ? "—" : `${Math.round(t.correctness * 100)}%`}</td>)}</tr>
              <tr><th scope="row">Excluded as infrastructure errors</th>{tools.map((t) => <td key={t.config_id} className="num">{t.excluded.infrastructure}</td>)}</tr>
              <tr><th scope="row">Tool calls, tokens</th>{tools.map((t) => { const rs = data.runs.filter((r) => r.config_id === t.config_id && tasks.includes(r.task_id) && r.executed_confirmed && r.status !== "infrastructure_error"); const calls = rs.map((r) => r.trace_stats?.tool_calls).filter((x): x is number => x != null); const fails = rs.reduce((s, r) => s + (r.trace_stats?.failed_tool_calls ?? 0), 0); const out = rs.map((r) => r.usage.output_tokens).filter((x): x is number => x != null);
                return <td key={t.config_id} className="num text-xs">{calls.length ? `${calls.reduce((a, b) => a + b, 0)} calls (${fails} failed) · ` : ""}{out.length ? `median ${[...out].sort((a, b) => a - b)[out.length >> 1].toLocaleString()} output tokens` : "—"}</td>; })}</tr></tbody></table>
            <p className="mt-3 text-xs text-muted">Token counts are defined differently by the two tools (one excludes cached input) and are not compared. See the <Link className="text-blue underline" href="/lab/">Evaluation Lab</Link> for every run’s trace.</p></div></details>
      </>}
    </div>
  );
}
