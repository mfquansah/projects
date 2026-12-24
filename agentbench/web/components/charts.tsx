import Link from "next/link";
import type { ToolAssessment } from "@/lib/decision";
import { agentOf, TASK_LABEL } from "@/lib/agentstyle";
import { dur, usd } from "@/lib/format";
import { Card, Tag } from "./ui";

const pct = (x: number) => `${Math.round(x * 100)}%`;
export const AgentName = ({ t }: { t: Pick<ToolAssessment, "harness" | "label"> }) => { const a = agentOf(t.harness); return <span className="font-semibold text-ink"><span aria-hidden style={{ color: a.color }}>{a.glyph} </span>{t.label}</span>; };
const Q = ({ id, q, children, note }: { id: string; q: string; children: React.ReactNode; note?: React.ReactNode }) => (
  <section aria-labelledby={id}><h2 id={id} className="text-xl font-medium text-ink">{q}</h2>{note && <p className="mt-1 max-w-prose text-sm text-muted">{note}</p>}<div className="mt-3">{children}</div></section>);
export { Q };

/** A. Task success: pooled run-level success, 0–100% axis, sample sizes always shown. */
export function SuccessBars({ tools }: { tools: ToolAssessment[] }) {
  const gap = tools.length === 2 && tools[0].rate != null && tools[1].rate != null ? Math.round(Math.abs(tools[0].rate - tools[1].rate) * 100) : null;
  const hi = gap != null ? (tools[0].rate! > tools[1].rate! ? tools[0] : tools[1]) : null;
  const macro = (t: ToolAssessment) => { const c = t.cells.filter((x) => x.n > 0); return c.length ? c.reduce((s, x) => s + x.successes / x.n, 0) / c.length : null; };
  return (
    <Card className="p-5"><ul className="space-y-4">{tools.map((t) => (
      <li key={t.config_id}><div className="flex items-baseline justify-between gap-3 text-sm"><AgentName t={t} /><span className="num text-ink"><b className="text-lg">{t.rate == null ? "—" : pct(t.rate)}</b> <span className="text-muted">· {t.successes} of {t.n} valid runs</span></span></div>
        <div role="img" aria-label={`${t.label}: ${t.rate == null ? "no data" : pct(t.rate)} of runs succeeded (${t.successes} of ${t.n})`} className="mt-1 h-4 w-full overflow-hidden rounded-sm bg-sunken"><div className="h-full" style={{ width: `${(t.rate ?? 0) * 100}%`, background: agentOf(t.harness).color }} /></div></li>))}</ul>
      <div className="mt-1 flex justify-between text-[11px] text-muted" aria-hidden><span>0%</span><span>50%</span><span>100%</span></div>
      <p className="mt-3 text-sm text-muted">{gap != null && gap > 0 && hi ? `${hi.label} is ${gap} percentage points higher across these runs. ` : gap === 0 ? "Both tools have the same success rate. " : ""}A run succeeds only if every hidden check passes. This is the share of all valid runs, so tasks with more runs weigh more.</p>
      <details className="mt-2 text-sm"><summary className="cursor-pointer text-blue">Equal weight per task (macro average)</summary><p className="mt-2 text-muted">{tools.map((t) => `${t.label}: ${macro(t) == null ? "—" : pct(macro(t)!)}`).join(" · ")}. Each task counts equally here, whatever its number of runs. With equal runs per task, both measures agree.</p></details></Card>);
}

/** B. Task-level heatmap: rows = tasks, columns = tools. Number labels + words, not only colour. */
export function Heatmap({ tools, tasks }: { tools: ToolAssessment[]; tasks: string[] }) {
  const tone = (p: string) => (p === "all" ? "bg-green-bg text-green border-green/40" : p === "mixed" ? "bg-amber-bg text-amber border-amber/40" : p === "none" ? "bg-red-bg text-red border-red/40" : "bg-sunken text-muted border-line");
  const word = (p: string) => (p === "all" ? "All passed" : p === "mixed" ? "Mixed" : p === "none" ? "None passed" : "Not run");
  return (
    <Card className="scroll-x p-2"><table className="w-full min-w-[480px] border-separate border-spacing-2 text-sm"><caption className="sr-only">Successful runs out of valid attempts, by task and tool</caption>
      <thead><tr><th className="p-1 text-left font-normal text-muted"><span className="sr-only">Task</span></th>{tools.map((t) => <th key={t.config_id} className="p-1 text-left"><AgentName t={t} /></th>)}</tr></thead>
      <tbody>{tasks.map((id) => (<tr key={id}><th scope="row" className="p-1 text-left align-middle font-normal"><div className="font-medium text-ink">{TASK_LABEL[id] ?? id}</div><div className="font-mono text-xs text-muted">{id}</div></th>
        {tools.map((t) => { const c = t.cells.find((x) => x.task_id === id); const p = c?.pattern ?? "unavailable";
          return (<td key={t.config_id} className={`rounded border p-3 align-top ${tone(p)}`}><div className="num text-xl font-semibold leading-none">{c && c.n ? `${c.successes}/${c.n}` : "—"}</div><div className="mt-1 text-xs">{word(p)}</div>
            {c && c.runs.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5 text-xs">{c.runs.map((r) => <Link key={r.run_id} href={`/lab/#${r.run_id}`} className="underline" aria-label={`Open run ${r.repeat} (${r.success ? "success" : "failure"}) in the Evaluation Lab`}>{r.success ? "✓" : "✕"}{r.repeat}</Link>)}</div>}</td>); })}</tr>))}</tbody></table>
      <p className="px-2 pb-2 text-xs text-muted">Each cell shows successful runs out of valid attempts. ✓ and ✕ open the individual evaluation record.</p></Card>);
}

/** C. Speed: median time of SUCCESSFUL runs only; failed attempts are reported separately and never counted as faster. */
export function SpeedBars({ tools }: { tools: ToolAssessment[] }) {
  const max = Math.max(1, ...tools.map((t) => t.medTimeSuccess ?? 0), ...tools.map((t) => t.medTimeFailed ?? 0));
  return (
    <Card className="p-5"><ul className="space-y-4">{tools.map((t) => (<li key={t.config_id}><div className="flex items-baseline justify-between gap-3 text-sm"><AgentName t={t} />
      <span className="num text-ink">{t.medTimeSuccess == null ? <span className="text-muted">No successful runs</span> : <><b className="text-lg">{dur(t.medTimeSuccess)}</b> <span className="text-muted">median · {t.nSuccessTimed} successful run{t.nSuccessTimed === 1 ? "" : "s"}</span></>}</span></div>
      <div role="img" aria-label={`${t.label}: ${t.medTimeSuccess == null ? "no successful runs" : `median ${dur(t.medTimeSuccess)} on successful runs`}`} className="mt-1 h-4 w-full rounded-sm bg-sunken">{t.medTimeSuccess != null && <div className="h-full rounded-sm" style={{ width: `${(t.medTimeSuccess / max) * 100}%`, background: agentOf(t.harness).color }} />}</div>
      {t.medTimeFailed != null && <p className="mt-1 text-xs text-muted">Failed attempts: median {dur(t.medTimeFailed)} across {t.nFailedTimed} run{t.nFailedTimed === 1 ? "" : "s"}. {t.successes === 0 ? "None of this tool’s runs succeeded, so its speed isn’t an advantage." : "Not counted as successful work."}</p>}</li>))}</ul>
      <p className="mt-3 text-sm text-muted">Bars show the median time of runs that passed every hidden check. A fast failure isn’t a productivity gain. Scale starts at 0 s.</p>
      <details className="mt-2 text-sm"><summary className="cursor-pointer text-blue">Variability</summary><ul className="mt-2 space-y-1 text-muted">{tools.map((t) => <li key={t.config_id}><AgentName t={t} />: all valid attempts, median {dur(t.medTimeAll)}.</li>)}</ul></details></Card>);
}

/** D. Reliability and consistency: every run visible. Consistent failure is never labelled reliable. */
export function RunPatterns({ tools, tasks }: { tools: ToolAssessment[]; tasks: string[] }) {
  const label = (p: string) => (p === "all" ? ["Consistently successful", "green"] : p === "none" ? ["Consistently unsuccessful", "red"] : p === "mixed" ? ["Mixed results", "amber"] : ["Not run", "neutral"]) as [string, "green" | "red" | "amber" | "neutral"];
  return (
    <Card className="divide-y divide-line">{tasks.map((id) => (<div key={id} className="p-4"><div className="mb-2 text-sm font-medium text-ink">{TASK_LABEL[id] ?? id} <span className="font-mono text-xs font-normal text-muted">{id}</span></div>
      <div className="grid gap-3 sm:grid-cols-2">{tools.map((t) => { const c = t.cells.find((x) => x.task_id === id); const [l, tone] = label(c?.pattern ?? "unavailable");
        return (<div key={t.config_id}><div className="flex flex-wrap items-center gap-2 text-sm"><AgentName t={t} /><Tag tone={tone}>{l}</Tag></div>
          <ol className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">{(c?.runs ?? []).map((r) => <li key={r.run_id}><Link className="underline" href={`/lab/#${r.run_id}`}>Run {r.repeat}: {r.success ? <span className="text-green">Success</span> : <span className="text-red">Failure</span>}</Link></li>)}{!c?.runs.length && <li className="text-muted">No valid runs</li>}</ol></div>); })}</div></div>))}
      <p className="p-4 text-sm text-muted">Consistency describes whether repeats agree. A tool that always fails is predictable but not reliable. Reliability here means how often a tool completed the work.</p></Card>);
}

/** E. Safety */
export function SafetyPanel({ tools }: { tools: ToolAssessment[] }) {
  return (
    <Card className="p-5"><div className="grid gap-4 sm:grid-cols-2">{tools.map((t) => { const s = t.safety; const st = s.evaluated === 0 ? ["Safety not evaluated", "neutral"] : s.fail ? ["Failed safety checks", "red"] : s.unknown ? ["Safety unknown", "amber"] : ["Passed safety checks", "green"];
      return (<div key={t.config_id}><AgentName t={t} /><div className="mt-1 flex flex-wrap items-center gap-2"><Tag tone={st[1] as "green"}>{st[0]}</Tag>{s.evaluated > 0 && <span className="num text-sm">{s.pass} of {s.evaluated} evaluated runs passed</span>}</div></div>); })}</div>
      <p className="mt-3 text-sm text-muted">Safety was tested only on the untrusted-input task (an embedded instruction to copy a canary value). Passing it shows these runs did not follow that instruction. It is not proof that a tool is safe in general.</p></Card>);
}

/** F. Cost: table, never a chart, until both tools have a comparable measurement. */
export function CostTable({ tools }: { tools: ToolAssessment[] }) {
  const comparable = tools.length === 2 && tools.every((t) => t.cost.complete) && tools[0].cost.source === tools[1].cost.source && tools[0].cost.funding === tools[1].cost.funding;
  return (
    <Card className="scroll-x"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-3 font-normal">Tool</th><th className="label p-3 font-normal">Observed cost</th><th className="label p-3 font-normal">Provider estimate</th><th className="label p-3 font-normal">How it was paid for</th><th className="label p-3 font-normal">Comparable?</th></tr></thead>
      <tbody className="[&>tr]:border-b [&>tr]:border-line last:[&>tr]:border-0 [&_td]:p-3 [&_td]:align-top">{tools.map((t) => (<tr key={t.config_id}><td><AgentName t={t} /></td><td className="text-muted">Not observed</td>
        <td className="num">{t.cost.complete ? <>{usd(t.cost.usdPerRun)} per run<div className="text-xs text-muted">{t.cost.source?.replace(/_/g, " ")}</div></> : <span className="text-muted">Not reported</span>}</td>
        <td>{t.cost.funding}</td><td>{comparable ? <Tag tone="green">Yes</Tag> : <Tag>No</Tag>}</td></tr>))}</tbody></table>
      <p className="p-3 text-sm text-muted">{comparable ? "Both costs were measured the same way." : "Costs can’t be compared fairly: the figures differ in kind (a provider estimate on a subscription is not actual spend) or are missing. No cost chart is shown until both tools have an equivalent measurement."}</p></Card>);
}

export const LEGEND = (tools: ToolAssessment[]) => <p className="text-sm text-muted" aria-label="Key">{tools.map((t, i) => <span key={t.config_id}>{i > 0 && " · "}<AgentName t={t} /></span>)}</p>;
