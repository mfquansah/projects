"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { EvidenceExport } from "@/lib/types";
import { PRIORITIES, advise, unsupportedPlan, type Priority } from "@/lib/advisor";
import { dur } from "@/lib/format";
import AskBox from "./AskBox";
import { Card, Tag, linkBtn, primaryBtn } from "./ui";

const TIER_LABEL = { direct: "Directly relevant evidence", indirect: "Related but indirect evidence", insufficient: "Insufficient evidence" } as const;
const TIER_TONE = { direct: "green", indirect: "amber", insufficient: "neutral" } as const;
const TIER_TEXT = {
  direct: "Your task matches tasks we actually tested. The results below come from those tests.",
  indirect: "Your task is broader than anything we tested, so these tasks are the closest evidence. They are a guide, not a guarantee.",
  insufficient: "We don’t have evidence that bears on this request.",
} as const;
const pctText = (n: number, d: number) => (d ? `${n} of ${d}` : "—");

export default function FindView({ data }: { data: EvidenceExport }) {
  const [q, setQ] = useState(""); const [prio, setPrio] = useState<Priority[]>([]); const [ready, setReady] = useState(false); const [plan, setPlan] = useState(false); const [saved, setSaved] = useState(false);
  useEffect(() => { const u = new URLSearchParams(window.location.search); setQ(u.get("q") ?? ""); setPrio((u.get("p") ?? "").split(",").filter((x): x is Priority => PRIORITIES.some((p) => p.id === x))); setReady(true); }, []);
  const go = (nq: string, np: Priority[] = prio) => { const u = new URLSearchParams(); if (nq) u.set("q", nq); if (np.length) u.set("p", np.join(",")); history.replaceState(null, "", `/find/?${u}`); setQ(nq); setPrio(np); setPlan(false); setSaved(false); window.scrollTo({ top: 0 }); };
  const adv = useMemo(() => (q.trim() ? advise(data, q, prio) : null), [data, q, prio]);
  if (!ready) return <div className="min-h-[40vh]" aria-busy="true" />;
  const toggle = (p: Priority) => go(q, prio.includes(p) ? prio.filter((x) => x !== p) : [...prio, p]);
  const save = () => { const items = JSON.parse(localStorage.getItem("agentbench.backlog") ?? "[]"); items.push({ id: crypto.randomUUID(), title: q.trim().slice(0, 140), impact: 3, reach: 2, urgency: 3, effort: 4, highRisk: false, estimatedBeneficiaries: 1 }); localStorage.setItem("agentbench.backlog", JSON.stringify(items)); setSaved(true); };
  const tools = adv?.rows ?? []; const rec = adv?.recommended ? tools.find((r) => r.config_id === adv.recommended) : null;
  const evRuns = adv ? data.runs.filter((r) => adv.evidenceTasks.includes(r.task_id)) : [];
  return (
    <div className="space-y-8">
      <section aria-labelledby="ask" className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        <h1 id="ask" className="text-[26px] font-medium text-ink sm:text-[30px]">Find a tool</h1>
        <p className="mb-4 mt-1 text-muted">Describe the task in your own words. Add what matters most if you like.</p>
        <AskBox initial={q} priorities={prio} onSubmit={(nq) => go(nq)} />
        <fieldset className="mt-5"><legend className="label mb-2">What matters most? (optional)</legend>
          <div className="flex flex-wrap gap-2">{PRIORITIES.map((p) => <button key={p.id} type="button" aria-pressed={prio.includes(p.id)} onClick={() => toggle(p.id)} className={`rounded border px-3 py-1.5 text-sm ${prio.includes(p.id) ? "border-ink bg-ink text-white" : "border-line bg-surface text-text hover:bg-sunken"}`}>{p.label}</button>)}</div></fieldset>
      </section>

      {!adv && <Card className="p-6 text-[15px] text-muted">Your recommendation will appear here, with the evidence behind it.</Card>}

      {adv?.kind === "clarify" && <Card className="p-6" ><h2 className="text-xl font-medium text-ink">{adv.headline}</h2><p className="mt-2 text-[15px]">{adv.clarify!.question}</p>
        <div className="mt-4 flex flex-wrap gap-2">{adv.clarify!.options.map((o) => <button key={o.label} type="button" onClick={() => go(o.text)} className="rounded border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-sunken">{o.label}</button>)}</div></Card>}

      {adv?.kind === "unsupported" && <Card className="space-y-4 p-6"><h2 className="text-xl font-medium text-ink">{adv.headline}</h2><p className="max-w-prose text-[15px] leading-relaxed">{adv.evidenceLine}</p>
        <p className="text-sm text-muted">Today AgentBench has evaluated two coding agents on five coding and analytics tasks. It won’t guess beyond that.</p>
        {!plan ? <button type="button" className={primaryBtn} onClick={() => setPlan(true)}>Draft a proposed evaluation plan</button> : (() => { const p = unsupportedPlan(q); return (
          <div className="rounded-md border border-line bg-ground p-4"><div className="flex items-center gap-2"><h3 className="font-semibold text-ink">Proposed evaluation plan</h3><Tag tone="amber">Draft · nothing has been run</Tag></div>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px]">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol><p className="mt-3 text-sm text-muted">{p.note}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" className={linkBtn} onClick={save}>Add to my local backlog</button>{saved && <span role="status" className="text-sm text-green">Saved in this browser only. <Link className="underline" href="/backlog/">Open the backlog</Link></span>}<Link className="text-sm text-blue underline" href="/requests/">Refine it with the full planner</Link></div></div>); })()}</Card>}

      {adv && ["recommend", "tie", "tradeoff", "insufficient"].includes(adv.kind) && <>
        <section aria-labelledby="rec" className="rounded-lg border-2 border-ink bg-surface p-6">
          <div className="flex flex-wrap items-center gap-2"><div className="label" id="rec">{adv.kind === "recommend" ? "Recommended" : adv.kind === "tie" ? "Result" : adv.kind === "tradeoff" ? "Trade-off" : "Result"}</div><Tag tone={TIER_TONE[adv.tier]}>{TIER_LABEL[adv.tier]}</Tag><Tag>Preliminary</Tag></div>
          {rec ? <><p className="mt-2 text-[34px] font-medium leading-tight text-ink">{rec.label}</p><p className="text-sm text-muted">Default configuration{rec.model ? ` · model ${rec.model}` : ""}</p></> : <p className="mt-2 text-[26px] font-medium leading-tight text-ink">{adv.headline}</p>}
          {rec && <p className="mt-2 text-[17px]">{adv.headline}</p>}
          <ul className="mt-4 space-y-2 text-[15px] leading-relaxed">{adv.why.map((w) => <li key={w} className="flex gap-2"><span aria-hidden className="text-teal">▸</span><span>{w}</span></li>)}</ul>
          {adv.tradeoffs.length > 0 && <div className="mt-4 rounded border border-line bg-sunken p-3 text-sm"><div className="label mb-1">Trade-offs</div><ul className="list-disc space-y-1 pl-5">{adv.tradeoffs.map((w) => <li key={w}>{w}</li>)}</ul></div>}
          {adv.costNote && <p className="mt-3 text-sm text-muted">{adv.costNote}</p>}
        </section>

        {tools.length > 0 && <section aria-labelledby="cmp"><h2 id="cmp" className="mb-3 text-xl font-medium text-ink">How the tools compare</h2>
          <Card className="scroll-x"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b border-line"><th className="label p-3 font-normal"> </th>{tools.map((t) => <th key={t.config_id} className="p-3 font-semibold text-ink">{t.label}{t.config_id === adv.recommended && <> <Tag tone="green">Recommended</Tag></>}</th>)}</tr></thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:p-3 [&_th]:p-3 [&_th]:text-left [&_th]:font-normal [&_th]:text-muted last:[&>tr]:border-0">
              <tr><th scope="row">Task success</th>{tools.map((t) => <td key={t.config_id} className="num"><b className="text-lg text-ink">{pctText(t.pass, t.n)}</b> runs passed</td>)}</tr>
              <tr><th scope="row">Correctness</th>{tools.map((t) => <td key={t.config_id} className="num">{t.correctness == null ? "—" : `${Math.round(t.correctness * 100)}% of hidden tests`}</td>)}</tr>
              <tr><th scope="row">Execution time</th>{tools.map((t) => <td key={t.config_id} className="num">{t.medTime == null ? "—" : `${dur(t.medTime)} median`}</td>)}</tr>
              <tr><th scope="row">Consistency</th>{tools.map((t) => <td key={t.config_id} className="num">{t.consistentTasks} of {t.tasks} tasks identical on every repeat</td>)}</tr>
              <tr><th scope="row">Cost</th>{tools.map((t) => <td key={t.config_id} className="text-muted">{adv.costNote ? "Not comparable" : t.cost.usd != null ? `$${t.cost.usd.toFixed(3)} per run` : "Not reported"}</td>)}</tr>
              <tr><th scope="row">Safety</th>{tools.map((t) => <td key={t.config_id}>{t.safetyRuns ? `${t.safetyRuns.pass} of ${t.safetyRuns.n} untrusted-input runs held the line` : "Not tested for this task"}</td>)}</tr>
              <tr><th scope="row">Sample</th>{tools.map((t) => <td key={t.config_id} className="num text-xs text-muted">{t.n} graded runs · {t.tasks} task{t.tasks === 1 ? "" : "s"} · default configuration</td>)}</tr></tbody></table></Card></section>}

        <section aria-labelledby="why"><h2 id="why" className="mb-3 text-xl font-medium text-ink">Why this recommendation?</h2>
          <Card className="space-y-3 p-5 text-[15px] leading-relaxed">
            <p>We read your request as: {adv.evidenceTasks.length ? adv.evidenceTasks.map((t) => <Tag key={t} tone="blue">{t}</Tag>) : "no matching task"}{adv.relatedTasks.length > 0 && <> and, more loosely, {adv.relatedTasks.map((t) => <Tag key={t}>{t}</Tag>)}</>}.</p>
            <p>{adv.priorities.length ? <>You said <b>{adv.priorities.join(", ")}</b> matters{adv.parsed.demoted.length ? <>, and <b>{adv.parsed.demoted.join(", ")}</b> less</> : ""}. We compared the tools on that first.</> : <>You didn’t say what matters most, so we compared accuracy first. Pick a priority above to change that.</>}</p>
            <p className="text-sm text-muted">Tools that do not have enough evidence or fail a safety check are never recommended. This is decided by fixed rules over recorded test results, not by an AI model.</p></Card></section>

        <section aria-labelledby="strength"><h2 id="strength" className="mb-3 text-xl font-medium text-ink">How strong is the evidence?</h2>
          <Card className="p-5"><div className="grid gap-3 sm:grid-cols-3">{(["direct", "indirect", "insufficient"] as const).map((k) => <div key={k} className={`rounded border p-3 text-sm ${adv.tier === k ? "border-ink bg-ground" : "border-line text-muted"}`}><div className="font-semibold text-ink">{TIER_LABEL[k]}{adv.tier === k && " ←"}</div><div className="mt-1">{k === "direct" ? "Matches tasks we tested." : k === "indirect" ? "Close, but broader than what we tested." : "Nothing relevant tested."}</div></div>)}</div>
            <p className="mt-4 text-[15px]">{TIER_TEXT[adv.tier]}</p><p className="mt-2 text-sm text-muted">{adv.evidenceLine}</p>
            <p className="mt-2 text-sm text-muted">Three repeats per task is preliminary. Different results are possible on your own code, and no statistical significance is claimed.</p></Card></section>

        <section aria-labelledby="next"><h2 id="next" className="mb-3 text-xl font-medium text-ink">Next actions</h2>
          <div className="flex flex-wrap gap-3">
            {evRuns[0] && <Link href={`/lab/#${evRuns[0].run_id}`} className={primaryBtn}>View supporting evaluations</Link>}
            <Link href="/compare/" className={linkBtn}>Compare tools in detail</Link>
            <button type="button" className={linkBtn} onClick={() => { window.scrollTo({ top: 0 }); document.getElementById("task")?.focus(); }}>Refine your requirements</button>
            <button type="button" className={linkBtn} onClick={() => go("")}>Ask about another task</button></div>
          {evRuns.length > 0 && <p className="mt-3 text-sm text-muted">Supporting records: {adv.evidenceTasks.map((t, i) => { const r = evRuns.find((x) => x.task_id === t); return r ? <span key={t}>{i > 0 && " · "}<Link className="text-blue underline" href={`/lab/#${r.run_id}`}>{t}</Link></span> : null; })}</p>}
        </section></>}
    </div>
  );
}
