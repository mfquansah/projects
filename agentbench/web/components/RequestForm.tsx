"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, primaryBtn, linkBtn } from "./ui";

const KEY = "agentbench.backlog"; const sel = "mt-1 block w-full rounded border border-line bg-white px-3 py-2 text-[15px]";
// Criteria the maintainer uses to order the backlog. Documented, not hidden.
export const CRITERIA = [["Frequency", "How often this kind of task comes up."], ["Users affected", "How many people would use the answer."], ["Impact", "How much a better choice would change the outcome."], ["Risk", "The cost of a wrong choice, including safety or compliance."], ["Cost", "What an evaluation would cost to run."], ["Feasibility", "Whether the task can be graded objectively with synthetic data."], ["Evidence gap", "How little is known about it today."]];
export default function RequestForm() {
  const [f, setF] = useState({ task: "", tools: "", success: "", constraints: "", contact: "" }); const [consent, setConsent] = useState(false); const [done, setDone] = useState<string | null>(null);
  useEffect(() => { const t = new URLSearchParams(window.location.search).get("task"); if (t) setF((x) => ({ ...x, task: t })); }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const record = () => ({ kind: "evaluation_request", task: f.task.trim(), tools: f.tools.trim(), success_criteria: f.success.trim(), constraints: f.constraints.trim(), contact: f.contact.trim() || null, created: new Date().toISOString().slice(0, 10), stored: "this browser only" });
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!consent || !f.task.trim()) return;
    const items = JSON.parse(localStorage.getItem(KEY) ?? "[]"); items.push({ id: crypto.randomUUID(), title: f.task.trim().slice(0, 140), impact: 3, reach: 2, urgency: 3, effort: 4, highRisk: false, estimatedBeneficiaries: 1, request: record() }); localStorage.setItem(KEY, JSON.stringify(items)); setDone("Saved to your local backlog in this browser. Nothing was sent to a server."); };
  const copy = async () => { await navigator.clipboard?.writeText(JSON.stringify(record(), null, 2)); setDone("Copied. You can send it to the maintainer yourself."); };
  return (
    <div className="space-y-6">
      <header><h1 className="text-[32px] font-medium text-ink">Request an evaluation</h1><p className="mt-1 max-w-prose text-muted">Tell us what you need to know. Requests are prioritized, never run automatically, and any paid evaluation needs the owner&apos;s approval and a bounded budget.</p></header>
      <Card className="border-l-4 border-l-amber p-4 text-[15px]"><b className="text-ink">Do not include confidential data.</b> Describe the kind of task, not your real files or secrets. Evaluations use synthetic data only.</Card>
      <form onSubmit={save} className="space-y-4 rounded-lg border border-line bg-surface p-5">
        <label className="block text-sm font-medium text-ink">What task should be evaluated?<textarea required value={f.task} onChange={set("task")} rows={3} maxLength={400} className={sel} /></label>
        <label className="block text-sm font-medium text-ink">Which tools do you want compared? <span className="font-normal text-muted">(optional)</span><input value={f.tools} onChange={set("tools")} maxLength={200} className={sel} /></label>
        <label className="block text-sm font-medium text-ink">What would success look like?<textarea value={f.success} onChange={set("success")} rows={2} maxLength={300} className={sel} /></label>
        <label className="block text-sm font-medium text-ink">Constraints <span className="font-normal text-muted">(privacy, budget, environment)</span><input value={f.constraints} onChange={set("constraints")} maxLength={200} className={sel} /></label>
        <label className="block text-sm font-medium text-ink">Contact <span className="font-normal text-muted">(optional)</span><input value={f.contact} onChange={set("contact")} maxLength={120} className={sel} /></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-[#13233f]" /><span>I understand this is stored only in my browser until I choose to share it, and that I have not included confidential information.</span></label>
        <div className="flex flex-wrap items-center gap-3"><button disabled={!consent} className={`${primaryBtn} disabled:opacity-50`}>Save to my local backlog</button><button type="button" disabled={!consent || !f.task.trim()} onClick={copy} className={`${linkBtn} disabled:opacity-50`}>Copy as JSON</button>{done && <span role="status" className="text-sm text-green">{done}</span>}</div></form>
      <Card className="p-5"><h2 className="font-semibold text-ink">How requests are prioritized</h2><dl className="mt-2 grid gap-x-4 gap-y-1 text-[15px] sm:grid-cols-[130px_1fr]">{CRITERIA.map(([k, v]) => <div key={k} className="contents"><dt className="font-medium text-ink">{k}</dt><dd className="text-muted">{v}</dd></div>)}</dl>
        <p className="mt-3 text-sm text-muted">There is no shared server-side backlog yet, so nothing you submit here is visible to anyone else. <Link className="text-blue underline" href="/backlog/">See your local backlog</Link>.</p></Card>
    </div>
  );
}
