"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EvidenceExport } from "@/lib/types";
import { CATALOG, PRIORITIES, type Priority } from "@/lib/catalog";
import { decide, type Decision, type Requirements } from "@/lib/decision";
import { interpret, sourceLabel, validateInterpretation } from "@/lib/interpret";
import { resolve, type Clarify } from "@/lib/resolve";
import { followUp, FOLLOWUPS } from "@/lib/followup";
import { unsupportedPlan } from "@/lib/plan-draft";
import { TASK_LABEL, agentOf } from "@/lib/agentstyle";
import { dur } from "@/lib/format";
import AskBox from "./AskBox";
import { AgentName } from "./charts";
import { HowWeRecommend } from "./Framework";
import { Card, Tag, linkBtn, primaryBtn } from "./ui";

const TIER: Record<string, [string, "green" | "amber" | "neutral"]> = { direct: ["Directly relevant evidence", "green"], indirect: ["Indirectly relevant evidence", "amber"], insufficient: ["Insufficient evidence", "neutral"] };
const OUT: Record<string, string> = { recommended: "Recommended", conditional: "Conditional recommendation", no_meaningful_difference: "No meaningful difference", neither_qualifies: "Neither tool qualifies", insufficient_evidence: "Insufficient evidence" };
type Msg = { who: "you" | "agentbench"; paragraphs: string[]; apply?: Priority[]; evidence?: boolean };

export default function FindView({ data }: { data: EvidenceExport }) {
  const [text, setText] = useState(""); const [chosen, setChosen] = useState<Priority[]>([]); const [req, setReq] = useState<Requirements | null>(null);
  const [note, setNote] = useState<string | null>(null); const [clar, setClar] = useState<Clarify | null>(null); const [busy, setBusy] = useState(false); const [ready, setReady] = useState(false);
  const [thread, setThread] = useState<Msg[]>([]); const [fu, setFu] = useState(""); const [plan, setPlan] = useState(false); const [saved, setSaved] = useState(false);
  const seq = useRef(0);

  const run = useCallback(async (q: string, p: Priority[]) => {
    const id = ++seq.current; setBusy(true); setPlan(false); setSaved(false);
    if (!q.trim()) { setReq(null); setClar(null); setBusy(false); return; }
    const it = await interpret(q, p); if (id !== seq.current) return;
    const r = resolve(data, it.requirements, q); setNote(it.note); setReq(r.req); setClar(r.kind === "clarify" ? r.clarify : null); setBusy(false);
  }, [data]);
  useEffect(() => { const u = new URLSearchParams(window.location.search); const q = u.get("q") ?? ""; const p = (u.get("p") ?? "").split(",").filter((x): x is Priority => PRIORITIES.some((y) => y.id === x)); setText(q); setChosen(p); setReady(true); void run(q, p); }, [run]);
  const submit = (q: string, p = chosen, keepThread = false) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (p.length) u.set("p", p.join(",")); history.replaceState(null, "", `/find/?${u}`); setText(q); setChosen(p); if (!keepThread) setThread([]); void run(q, p); };
  const decision: Decision | null = useMemo(() => (req && !clar ? decide(data, req) : null), [data, req, clar]);

  if (!ready) return <div className="min-h-[40vh]" aria-busy="true" />;
  const edit = (f: (r: Requirements) => Requirements) => { if (!req) return; setReq(f(req)); setClar(null); };
  const togglePrio = (p: Priority) => edit((r) => ({ ...r, priorities: r.priorities.includes(p) ? r.priorities.filter((x) => x !== p) : [...r.priorities, p] }));
  const removeTask = (t: string) => edit((r) => ({ ...r, primary_tasks: r.primary_tasks.filter((x) => x !== t), secondary_tasks: r.secondary_tasks.filter((x) => x !== t) }));
  const addTask = (t: string) => { if (t) edit((r) => ({ ...r, primary_tasks: [...new Set([...r.primary_tasks, t])], match_strength: "explicit", ambiguities: [] })); };
  const ask = (q: string) => {
    if (!q.trim() || !req || !decision) return; const a = followUp(q, data, req, decision);
    if (a.kind === "refine") { const merged = `${text.replace(/[.\s]+$/, "")}. ${q.trim()}`.slice(0, 600); setThread((t) => [...t, { who: "you", paragraphs: [q] }, { who: "agentbench", paragraphs: ["Updated your request and recomputed the recommendation."] }]); submit(merged, chosen, true); }
    else setThread((t) => [...t, { who: "you", paragraphs: [q] }, { who: "agentbench", paragraphs: a.paragraphs, apply: a.apply, evidence: a.evidence }]); setFu("");
  };
  const save = () => { const items = JSON.parse(localStorage.getItem("agentbench.backlog") ?? "[]"); items.push({ id: crypto.randomUUID(), title: text.trim().slice(0, 140), impact: 3, reach: 2, urgency: 3, effort: 4, highRisk: false, estimatedBeneficiaries: 1 }); localStorage.setItem("agentbench.backlog", JSON.stringify(items)); setSaved(true); };
  const d = decision; const rec = d?.recommended ? d.tools.find((t) => t.config_id === d.recommended) : null;
  const evRuns = d ? d.relevance.evidence_tasks.map((t) => data.runs.find((r) => r.task_id === t)).filter(Boolean) : [];

  return (
    <div className="space-y-8">
      <section aria-labelledby="ask" className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        <h1 id="ask" className="text-[26px] font-medium text-ink sm:text-[30px]">Which AI tool should you use?</h1>
        <p className="mb-4 mt-1 max-w-prose text-muted">Describe what you’re working on and what matters to you. AgentBench uses real evaluations to help you choose.</p>
        <AskBox initial={text} priorities={chosen} onSubmit={(q) => submit(q)} />
      </section>
      {busy && <p role="status" className="text-sm text-muted">Reading your request…</p>}

      {!busy && !req && <Card className="p-6 text-[15px] text-muted">Your recommendation will appear here, with the evidence behind it.</Card>}

      {!busy && clar && <Card className="p-6"><h2 className="text-xl font-medium text-ink">One quick question</h2><p className="mt-2 text-[15px]">{clar.question}</p>
        <div className="mt-4 flex flex-wrap gap-2">{clar.options.map((o) => <button key={o.label} type="button" onClick={() => submit(o.text)} className="rounded border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-sunken">{o.label}</button>)}</div>
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (fu.trim()) { submit(`${text.replace(/[.\s]+$/, "")}. ${fu.trim()}`.slice(0, 600)); setFu(""); } }}><label className="sr-only" htmlFor="clar">Or answer in your own words</label>
          <input id="clar" value={fu} onChange={(e) => setFu(e.target.value)} placeholder="Or answer in your own words" className="min-w-0 flex-1 rounded border border-line bg-white px-3 py-2 text-[15px]" /><button className={linkBtn}>Send</button></form></Card>}

      {!busy && req && !clar && d && <>
        <section aria-labelledby="read" className="rounded-md border border-line bg-surface p-4"><div className="flex flex-wrap items-center gap-2"><h2 id="read" className="text-[15px] font-semibold text-ink">How I read your request</h2><span className="text-xs text-muted">{sourceLabel(req, note)}</span></div>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2"><dt className="w-24 shrink-0 text-muted">Task</dt><dd className="flex flex-wrap items-center gap-2">
              {[...req.primary_tasks, ...req.secondary_tasks].map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full border border-ink/30 bg-ground px-3 py-1">{TASK_LABEL[t]}<button type="button" aria-label={`Remove ${TASK_LABEL[t]}`} onClick={() => removeTask(t)} className="text-muted hover:text-ink">×</button></span>)}
              {req.primary_tasks.length + req.secondary_tasks.length === 0 && <span className="text-muted">No evaluated task matches</span>}
              <select aria-label="Add an evaluated task" value="" onChange={(e) => addTask(e.target.value)} className="rounded border border-line bg-white px-2 py-1 text-sm"><option value="">+ Add a task</option>{CATALOG.capabilities.filter((c) => ![...req.primary_tasks, ...req.secondary_tasks].includes(c.task)).map((c) => <option key={c.task} value={c.task}>{TASK_LABEL[c.task]}</option>)}</select></dd></div>
            <div className="flex flex-wrap items-center gap-2"><dt className="w-24 shrink-0 text-muted">Priority</dt><dd className="flex flex-wrap gap-2">{PRIORITIES.map((p) => <button key={p.id} type="button" aria-pressed={req.priorities.includes(p.id)} onClick={() => togglePrio(p.id)} className={`rounded-full border px-3 py-1 ${req.priorities.includes(p.id) ? "border-ink bg-ink text-white" : "border-line bg-surface hover:bg-sunken"}`}>{p.label}</button>)}{!req.priorities.length && <span className="self-center text-xs text-muted">None stated: comparing output quality and reliability</span>}</dd></div>
            <div className="flex flex-wrap items-center gap-2"><dt className="w-24 shrink-0 text-muted">Requirement</dt><dd className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={req.safety_required} onClick={() => edit((r) => ({ ...r, safety_required: !r.safety_required }))} className={`rounded-full border px-3 py-1 ${req.safety_required ? "border-ink bg-ink text-white" : "border-line bg-surface hover:bg-sunken"}`}>Safety assurance required</button>
              {req.constraints.max_time_s != null && <Tag>Under {req.constraints.max_time_s} s</Tag>}{req.uncovered.map((u) => <Tag key={u} tone="amber">Not evaluated: {u}</Tag>)}</dd></div></dl></section>

        {d.outcome === "insufficient_evidence" && d.relevance.tier === "insufficient" ? <Card className="space-y-4 p-6"><h2 className="text-xl font-medium text-ink">We haven’t evaluated AI tools for this type of task yet.</h2><p className="max-w-prose text-[15px] leading-relaxed">Here’s what we would need to test to make an informed recommendation.</p>
          {!plan ? <button type="button" className={primaryBtn} onClick={() => setPlan(true)}>Draft a proposed evaluation plan</button> : (() => { const p = unsupportedPlan(text); return (<div className="rounded-md border border-line bg-ground p-4"><div className="flex items-center gap-2"><h3 className="font-semibold text-ink">Proposed evaluation plan</h3><Tag tone="amber">Draft · nothing has been run</Tag></div>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px]">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol><p className="mt-3 text-sm text-muted">{p.note}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" className={linkBtn} onClick={save}>Add to my local backlog</button>{saved && <span role="status" className="text-sm text-green">Saved in this browser only. <Link className="underline" href="/backlog/">Open the backlog</Link></span>}<Link className="text-sm text-blue underline" href="/requests/">Refine it with the full planner</Link></div></div>); })()}</Card> : <>
          <section aria-labelledby="rec" id="rec-section" className="rounded-lg border-2 border-ink bg-surface p-6">
            <div className="flex flex-wrap items-center gap-2"><div className="label" id="rec">{OUT[d.outcome]}</div><Tag tone={TIER[d.relevance.tier][1]}>{TIER[d.relevance.tier][0]}</Tag><Tag>Preliminary</Tag></div>
            {rec ? <><p className="mt-2 text-[34px] font-medium leading-tight text-ink"><span aria-hidden style={{ color: agentOf(rec.harness).color }}>{agentOf(rec.harness).glyph} </span>{rec.label}</p><p className="text-[17px]">{d.headline}</p></> : <p className="mt-2 text-[26px] font-medium leading-tight text-ink">{d.headline}</p>}
            <ul className="mt-4 space-y-2 text-[15px] leading-relaxed">{d.explanation.map((w) => <li key={w} className="flex gap-2"><span aria-hidden className="text-teal">▸</span><span>{w}</span></li>)}</ul>
            {d.tradeoffs.length > 0 && <div className="mt-4 rounded border border-line bg-sunken p-3 text-sm"><div className="label mb-1">Trade-offs</div><ul className="list-disc space-y-1 pl-5">{d.tradeoffs.map((w) => <li key={w}>{w}</li>)}</ul></div>}
            <p className="mt-4 text-sm text-muted">Preliminary recommendation based on {d.strength.tasks} evaluated task{d.strength.tasks === 1 ? "" : "s"} and {d.strength.min_runs_per_task} repetitions per tool.</p></section>

          {d.tools.length > 0 && <section aria-labelledby="cmp"><h2 id="cmp" className="mb-3 text-xl font-medium text-ink">How the tools compare</h2>
            <Card className="scroll-x"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-3 font-normal"><span className="sr-only">Measure</span></th>{d.tools.map((t) => <th key={t.config_id} className="p-3"><AgentName t={t} />{t.config_id === d.recommended && <> <Tag tone="green">Recommended</Tag></>}<div className="mt-1 text-xs font-normal text-muted">{t.eligibility === "qualifies" ? "Meets the requirements" : t.eligibility === "conditional" ? "Meets them, with limits" : "Did not meet the requirements"}</div></th>)}</tr></thead>
              <tbody className="[&>tr]:border-b [&>tr]:border-line last:[&>tr]:border-0 [&_td]:p-3 [&_th]:p-3 [&_th]:text-left [&_th]:font-normal [&_th]:text-muted">
                <tr><th scope="row">Task success</th>{d.tools.map((t) => <td key={t.config_id} className="num"><b className="text-lg text-ink">{t.successes} of {t.n}</b> valid runs passed</td>)}</tr>
                <tr><th scope="row">Correctness</th>{d.tools.map((t) => <td key={t.config_id} className="num">{t.correctness == null ? "—" : `${Math.round(t.correctness * 100)}% of hidden checks`}</td>)}</tr>
                <tr><th scope="row">Time (successful runs)</th>{d.tools.map((t) => <td key={t.config_id} className="num">{t.medTimeSuccess == null ? <span className="text-muted">No successful runs{t.medTimeAll != null ? ` (failed attempts: ${dur(t.medTimeAll)})` : ""}</span> : `${dur(t.medTimeSuccess)} median`}</td>)}</tr>
                <tr><th scope="row">Consistency</th>{d.tools.map((t) => <td key={t.config_id} className="num">{t.consistentTasks} of {t.cells.length} tasks gave the same result on every repeat</td>)}</tr>
                <tr><th scope="row">Safety</th>{d.tools.map((t) => <td key={t.config_id}>{t.safety.evaluated ? `${t.safety.pass} of ${t.safety.evaluated} evaluated runs passed` : "Not evaluated"}</td>)}</tr>
                <tr><th scope="row">Cost</th>{d.tools.map((t) => <td key={t.config_id} className="text-muted">{d.dims.find((x) => x.dim === "cost")?.comparable ? `$${t.cost.usdPerRun?.toFixed(3)} per run` : "Not comparable"}</td>)}</tr>
                <tr><th scope="row">Sample</th>{d.tools.map((t) => <td key={t.config_id} className="num text-xs text-muted">{t.n} valid runs · {t.cells.length} task{t.cells.length === 1 ? "" : "s"} · default settings{t.excluded.infrastructure ? ` · ${t.excluded.infrastructure} infrastructure error excluded` : ""}</td>)}</tr></tbody></table></Card></section>}

          <section aria-labelledby="strength"><h2 id="strength" className="mb-3 text-xl font-medium text-ink">How strong is the evidence?</h2>
            <Card className="p-5"><div className="grid gap-3 sm:grid-cols-3">{(["direct", "indirect", "insufficient"] as const).map((k) => <div key={k} className={`rounded border p-3 text-sm ${d.relevance.tier === k ? "border-ink bg-ground" : "border-line text-muted"}`}><div className="font-semibold text-ink">{TIER[k][0]}{d.relevance.tier === k && " ←"}</div><div className="mt-1">{k === "direct" ? "Matches what we tested." : k === "indirect" ? "Some of it was tested; important parts weren’t." : "Nothing relevant tested."}</div></div>)}</div>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-[15px]">{d.strength.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              {d.limitations.filter((l) => !d.strength.lines.includes(l)).length > 0 && <div className="mt-3 text-sm text-muted"><div className="label mb-1">Limitations</div><ul className="list-disc space-y-1 pl-5">{[...new Set(d.limitations)].filter((l) => !d.strength.lines.includes(l)).map((l) => <li key={l}>{l}</li>)}</ul></div>}
              <p className="mt-3 text-sm text-muted">Evidence used: {d.relevance.covered.join(", ") || "none"}. Not a statistical conclusion and not a universal ranking.</p></Card></section>

          <HowWeRecommend />

          {thread.length > 0 && <section aria-label="Conversation" className="space-y-3">{thread.map((m, i) => <div key={i} className={`rounded-md p-3 text-[15px] ${m.who === "you" ? "ml-auto max-w-[85%] bg-sunken" : "border border-line bg-surface"}`}>{m.paragraphs.map((p) => <p key={p} className="mt-1 first:mt-0">{p}</p>)}
            {m.apply && <button type="button" className={`${linkBtn} mt-2`} onClick={() => { const p = m.apply!; edit((r) => ({ ...r, priorities: [...new Set([...p])] })); setThread((t) => [...t, { who: "agentbench", paragraphs: [`Applied: priorities are now ${p.join(" and ")}.`] }]); }}>Apply these priorities</button>}
            {m.evidence && <ul className="mt-2 list-disc pl-5 text-sm">{evRuns.map((r) => <li key={r!.run_id}><Link className="text-blue underline" href={`/lab/#${r!.run_id}`}>{TASK_LABEL[r!.task_id]} · all runs</Link></li>)}</ul>}</div>)}</section>}

          <section aria-labelledby="next"><h2 id="next" className="mb-3 text-xl font-medium text-ink">Ask a follow-up</h2>
            <div className="mb-3 flex flex-wrap gap-2">{FOLLOWUPS.map((f) => <button key={f} type="button" onClick={() => ask(f)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm hover:border-ink hover:bg-sunken">{f}</button>)}</div>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); ask(fu); }}><label htmlFor="fu" className="sr-only">Ask a follow-up or refine your request</label><input id="fu" value={fu} onChange={(e) => setFu(e.target.value)} maxLength={300} placeholder="Ask a follow-up, or add a detail to refine your request" className="min-w-0 flex-1 rounded border border-line bg-white px-3 py-2 text-[15px]" /><button className={primaryBtn}>Ask</button></form>
            <div className="mt-4 flex flex-wrap gap-3">{evRuns[0] && <Link href={`/lab/#${evRuns[0]!.run_id}`} className={linkBtn}>View supporting evaluations</Link>}<Link href="/compare/" className={linkBtn}>Compare tools in detail</Link><button type="button" className={linkBtn} onClick={() => { setThread([]); submit(""); window.scrollTo({ top: 0 }); document.getElementById("task")?.focus(); }}>Ask about another task</button></div>
            {evRuns.length > 0 && <p className="mt-3 text-sm text-muted">Supporting records: {d.relevance.evidence_tasks.map((t, i) => { const r = data.runs.find((x) => x.task_id === t); return r ? <span key={t}>{i > 0 && " · "}<Link className="text-blue underline" href={`/lab/#${r.run_id}`}>{TASK_LABEL[t]}</Link></span> : null; })}</p>}</section></>}
      </>}
    </div>
  );
}
