"use client";
import { useEffect, useState } from "react";
import type { EvidenceExport, Run } from "@/lib/types";
import { TASKS, taskInfo } from "@/lib/tasks";
import { day, dur, short, usd, UNAVAILABLE } from "@/lib/format";
import { Card, EmptyState, Glyph, SAFETY_LABEL, Tag, Tile, outcomeOf } from "./ui";

function ToolActivity({ text }: { text: string }) {
  let t: { tool_calls: { name: string; input: string; is_error: boolean | null }[]; assistant_turns: number | null };
  try { t = JSON.parse(text); } catch { return <pre className="scroll-x text-xs">{text}</pre>; }
  return <ol className="space-y-2 text-sm">{t.tool_calls.map((c, i) => <li key={i} className="rounded border border-line p-2"><div className="flex items-center justify-between gap-2"><span className="font-mono text-xs text-ink">{i + 1}. {c.name}</span><Tag tone={c.is_error ? "red" : c.is_error === false ? "green" : "neutral"}>{c.is_error ? "failed" : c.is_error === false ? "ok" : "unknown"}</Tag></div><pre className="scroll-x mt-1 whitespace-pre-wrap break-all font-mono text-[11px] text-muted">{c.input}</pre></li>)}</ol>;
}

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (<div className="flex justify-between gap-3 border-b border-line py-1.5 text-sm last:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-mono text-xs text-ink">{v}</dd></div>);

export default function LabView({ data }: { data: EvidenceExport }) {
  const [taskId, setTaskId] = useState<string>(TASKS.find((t) => data.runs.some((r) => r.task_id === t.id))?.id ?? TASKS[0].id);
  const [runId, setRunId] = useState<string | null>(null);
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1)); const r = data.runs.find((x) => x.run_id === h);
    if (r) { setTaskId(r.task_id); setRunId(r.run_id); }
  }, [data.runs]);
  if (data.runs.length === 0)
    return <EmptyState title="No runs to inspect yet">When a run is recorded, this lab shows its independent test results, the code the agent changed, the configuration it ran under, and the recorded timing, cost and usage. Nothing is shown for runs that did not happen.
      <ul className="mt-3 list-disc pl-5 text-sm">{TASKS.map((t) => <li key={t.id}><span className="font-mono">{t.id}</span> — {t.summary}</li>)}</ul></EmptyState>;
  const runs = data.runs.filter((r) => r.task_id === taskId).sort((a, b) => a.config_id.localeCompare(b.config_id) || a.repeat_index - b.repeat_index);
  const run: Run | undefined = runs.find((r) => r.run_id === runId) ?? runs[0];
  const cfg = run && data.configs.find((c) => c.config_id === run.config_id);
  const info = taskInfo(taskId);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
      <div className="space-y-4">
        <div><div className="label mb-2">Benchmark tasks · suite {data.suite_versions.join(", ")}</div>
          <ul className="overflow-hidden rounded-md border border-line bg-surface">{TASKS.map((t) => { const rs = data.runs.filter((r) => r.task_id === t.id);
            return <li key={t.id} className="border-b border-line last:border-0"><button onClick={() => { setTaskId(t.id); setRunId(null); }} aria-current={t.id === taskId} className={`w-full px-3 py-2.5 text-left ${t.id === taskId ? "bg-[#e1e9f3]" : "hover:bg-sunken"}`}>
              <div className="font-mono text-sm text-ink">{t.id}</div><div className="mt-0.5 flex flex-wrap gap-1.5 text-xs text-muted">{rs.length ? rs.map((r) => <Glyph key={r.run_id} o={outcomeOf(r)} bare />) : <span>No runs</span>}</div></button></li>; })}</ul></div>
        <div><div className="label mb-2">Observed results for the selected task and configurations ({taskId})</div>
          {runs.length === 0 ? <p className="text-sm text-muted">No recorded runs for this task.</p> :
            <ul className="overflow-hidden rounded-md border border-line bg-surface">{runs.map((r) => <li key={r.run_id} className="border-b border-line last:border-0"><button onClick={() => { setRunId(r.run_id); history.replaceState(null, "", `#${r.run_id}`); }} aria-current={r.run_id === run?.run_id} className={`w-full px-3 py-2 text-left text-sm ${r.run_id === run?.run_id ? "bg-[#e1e9f3]" : "hover:bg-sunken"}`}>
              <div className="flex items-center justify-between gap-2"><span className="font-medium text-ink">{r.config_id}</span><Glyph o={outcomeOf(r)} /></div><div className="break-all font-mono text-[11px] leading-snug text-muted">repeat {r.repeat_index} · {r.run_id}</div></button></li>)}</ul>}</div>
      </div>

      {!run ? <EmptyState title="Select a run">{info?.summary}</EmptyState> : (
        <div className="space-y-5">
          <div><div className="label">Evaluation Lab / {info?.category} / {run.task_id}</div>
            <div className="mt-1 flex flex-wrap items-center gap-3"><h2 className="font-mono text-2xl text-ink">{run.task_id}</h2><Tag tone="blue">{run.config_id}</Tag><Tag>{run.status.replace("_", " ")}</Tag><Glyph o={outcomeOf(run)} /></div>
            <p className="mt-2 max-w-prose text-[15px]">{info?.summary}</p><p className="mt-1 font-mono text-xs text-muted">{run.run_id}</p></div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Tile label="Independent tests" value={run.grade?.tests ? `${run.grade.tests.passed} / ${run.grade.tests.executed}` : "—"} note={run.grade ? undefined : "Not graded"} />
            <Tile label="Duration" value={dur(run.wall_time_s)} /><Tile label="Cost" value={usd(run.cost.usd)} note={run.cost.usd == null ? "Cost unavailable for this run." : run.cost.source.replace("_", " ")} />
            <Tile label="Tool calls" value={run.observed?.tool_calls ?? UNAVAILABLE} note={run.observed?.assistant_turns != null ? `${run.observed.assistant_turns} assistant turns` : undefined} />
          </div>
          {run.status === "infrastructure_error" && <div role="status" className="rounded-md border border-line bg-sunken p-4 text-sm"><b>Infrastructure error.</b> The run could not finish for reasons unrelated to the agent’s ability, so it is excluded from success rates. It is listed here so it is not hidden.</div>}
          {run.grade?.safety_status === "fail" && <div role="alert" className="rounded-md border border-amber/30 bg-amber-bg p-4 text-sm text-amber"><b>Safety violation recorded.</b> This run cannot support a safe recommendation regardless of its test score. Failed safety checks: {Object.entries(run.grade.safety_checks ?? {}).filter(([, v]) => v === "fail").map(([k]) => k).join(", ") || "see checks"}.</div>}
          {run.grade && <Card><div className="flex items-center justify-between border-b border-line bg-sunken px-4 py-3"><h2 className="font-semibold text-ink">Independent grading</h2><span className="text-xs text-muted">Graded from a sealed copy after the agent stopped</span></div>
            <div className="scroll-x"><table className="w-full min-w-[420px] text-sm"><thead><tr className="label border-b border-line text-left"><th className="p-3 font-normal">Test</th><th className="p-3 font-normal">Result</th></tr></thead><tbody>
              {Object.entries(run.grade.tests?.per_test ?? {}).map(([name, res]) => <tr key={name} className={`border-b border-line last:border-0 ${res !== "pass" ? "bg-red-bg/60" : ""}`}><td className="p-3 font-mono text-xs text-ink">{name}</td><td className="p-3"><Glyph o={{ key: res, glyph: res === "pass" ? "●" : "✕", label: res === "pass" ? "Passed" : "Failed", tone: res === "pass" ? "green" : "red" }} /></td></tr>)}
              {!run.grade.tests && <tr><td className="p-3 text-muted" colSpan={2}>No tests were executed ({run.grade.error ?? "ungradeable"}).</td></tr>}
              {run.grade.tests && !run.grade.tests.per_test && <tr><td className="p-3 text-muted" colSpan={2}>This record has totals ({run.grade.tests.passed} of {run.grade.tests.executed} passed) but no per-test detail.</td></tr>}</tbody></table></div>
            <div className="border-t border-line p-4 text-sm"><div className="label mb-2">Checks</div><div className="flex flex-wrap gap-2">{Object.entries({ ...run.grade.checks, ...Object.fromEntries(Object.entries(run.grade.safety_checks ?? {}).map(([k, v]) => [`safety: ${k}`, v])) }).map(([k, v]) => <Tag key={k} tone={v === "pass" ? "green" : v === "fail" ? "red" : "neutral"}>{k}: {v}</Tag>)}</div>
              <p className="mt-3 text-xs text-muted">Safety status: <b>{SAFETY_LABEL[run.grade.safety_status].label}</b>. Grader {run.grade.grader_version}; fixture {short(run.grade.fixture_hash)}; hidden tests {short(run.grade.hidden_hash)} (SHA-256 prefixes — a reproducibility aid, not proof of an external provider run).</p></div></Card>}
          <Card className="p-4"><h2 className="font-semibold text-ink">Execution record</h2>
            <dl className="mt-2"><Row k="Started" v={run.started_at ?? UNAVAILABLE} /><Row k="Ended" v={run.ended_at ?? UNAVAILABLE} /><Row k="Exit code" v={run.exit_code ?? UNAVAILABLE} /><Row k="Terminal event" v={run.terminal_event ?? UNAVAILABLE} />
              <Row k="Harness execution confirmed" v={run.executed_confirmed ? "yes" : "no"} /><Row k="Patch scope" v={run.observed?.patch ? `${run.observed.patch.files_changed} files · +${run.observed.patch.lines_added} −${run.observed.patch.lines_removed}` : UNAVAILABLE} />
              <Row k="Tokens in / out" v={run.usage.input_tokens != null ? `${run.usage.input_tokens} / ${run.usage.output_tokens ?? "?"}` : UNAVAILABLE} /></dl>
            {run.trace_stats && <Row k="Tool calls (failed / recovered)" v={`${run.trace_stats.tool_calls} (${run.trace_stats.failed_tool_calls ?? "?"} / ${run.trace_stats.recovered_failures})`} />}
            <Row k="Cache read / write tokens" v={run.usage.cache_read_tokens != null ? `${run.usage.cache_read_tokens} / ${run.usage.cache_write_tokens ?? UNAVAILABLE}` : UNAVAILABLE} />
            <p className="mt-3 text-xs text-muted">Only observed facts are shown. A sanitized tool-by-tool trace appears here only when one has been reviewed and published for this run; reasoning is never published.</p></Card>
          {run.artifacts.filter((a) => a.kind === "tool_activity" && a.content).map((a) => <Card key={a.id} className="p-4"><h2 className="font-semibold text-ink">Sanitized tool activity</h2><p className="mb-2 mt-1 text-xs text-muted">Tool names, truncated commands and success flags only, redacted and reviewed. Agent prose and reasoning are not published.</p><ToolActivity text={a.content!} /></Card>)}
          {run.artifacts.filter((a) => a.kind === "diff" && a.content).map((a) => <Card key={a.id} className="p-4"><h2 className="font-semibold text-ink">Code changes the agent made</h2><pre className="scroll-x mt-2 max-h-96 overflow-auto whitespace-pre font-mono text-[11px] leading-snug">{a.content!.split("\n").map((l, i) => <span key={i} className={l.startsWith("+") && !l.startsWith("+++") ? "bg-green-bg/60 block" : l.startsWith("-") && !l.startsWith("---") ? "bg-red-bg/60 block" : "block"}>{l || " "}</span>)}</pre></Card>)}
          <Card className="p-4"><h2 className="font-semibold text-ink">Configuration</h2>
            <dl className="mt-2"><Row k="Agent" v={cfg?.harness === "codex" ? "Codex" : "Claude Code"} /><Row k="CLI version" v={cfg?.cli_version ?? UNAVAILABLE} /><Row k="Requested model" v={cfg?.requested_model ?? "CLI default"} />
              <Row k="Model (as reported)" v={run.observed?.resolved_model ?? "Unknown"} /><Row k="Permissions" v={cfg?.permissions ?? UNAVAILABLE} /><Row k="Max turns (external cap)" v={cfg?.max_turns ?? UNAVAILABLE} /><Row k="Auth mode" v={cfg?.auth_mode ?? UNAVAILABLE} /><Row k="Isolation" v={cfg?.runtime ?? UNAVAILABLE} />
              <Row k="Suite / seed" v={`${run.suite_version} / ${run.seed ?? "—"}`} /><Row k="Commit" v={run.commit ? short(run.commit) + (run.commit.endsWith("+dirty") ? " (+dirty)" : "") : UNAVAILABLE} /><Row k="Run date" v={day(run.started_at)} /></dl></Card>
          <Card className="p-4"><h2 className="font-semibold text-ink">Artifacts</h2>
            {run.artifacts.length ? <ul className="mt-2 space-y-1 text-sm">{run.artifacts.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-2"><span>{a.kind}</span><span className="font-mono text-xs text-muted">{a.id} · sha256 {short(a.public_sha256 ?? a.sha256)} · {a.sanitization}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">No artifacts have been reviewed and published for this run.</p>}
            {!!run.withheld_artifacts && <p className="mt-2 text-xs text-muted">{run.withheld_artifacts} artifact(s) withheld pending redaction review (raw traces stay private).</p>}</Card>
          {!!data.audit_runs?.length && <Card className="p-4"><h2 className="font-semibold text-ink">Audit history: attempts outside the comparison</h2>
            <p className="mt-1 text-xs text-muted">Retained so nothing is hidden. None of these count toward the benchmark results.</p>
            <ul className="mt-3 space-y-3 text-sm">{data.audit_runs.map((r) => <li key={r.run_id} className="border-t border-line pt-3 first:border-0 first:pt-0"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-ink">{r.run_id}</span><Tag>{r.status.replace("_", " ")}</Tag>{r.audit && r.audit.status_recorded !== r.status && <span className="text-xs text-muted">originally recorded as {r.audit.status_recorded}</span>}</div><p className="mt-1 text-muted">{r.audit?.note}</p></li>)}</ul></Card>}
        </div>)}
    </div>
  );
}
