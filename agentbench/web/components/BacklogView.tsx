"use client";
import { useEffect, useState } from "react";
import { WEIGHTS, effective, score, sortItems, type Item } from "@/lib/backlog";
import { Card, EmptyState, Tag, primaryBtn } from "./ui";

const KEY = "agentbench.backlog";
const sel = "rounded border border-line bg-white px-2 py-1.5 text-sm";
const Scale = ({ label, v, on }: { label: string; v: number; on: (n: number) => void }) => (<label className="block text-xs font-medium text-ink">{label}<select value={v} onChange={(e) => on(+e.target.value)} className={`${sel} mt-1 block w-full`}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>);

export default function BacklogView() {
  const [items, setItems] = useState<Item[]>([]); const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState({ title: "", impact: 3, reach: 3, urgency: 3, effort: 3, highRisk: false, beneficiaries: 10 });
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { setItems([]); } setReady(true); }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, ready]);
  const upd = (id: string, p: Partial<Item>) => setItems(items.map((i) => (i.id === id ? { ...i, ...p } : i)));
  return (
    <div className="space-y-6">
      <Card className="p-5"><h2 className="font-semibold text-ink">Prioritization policy (illustrative)</h2>
        <p className="mt-1 text-sm">Each of impact, reach, urgency/risk and effort is scored 1–5. Priority = {WEIGHTS.impact}×impact + {WEIGHTS.reach}×reach + {WEIGHTS.urgency}×urgency + {WEIGHTS.ease}×(6 − effort). A human can override a score with a written reason, and high-risk cases bypass the numeric queue. This is an example policy, not any organization’s policy. Estimated beneficiaries are the requester’s estimates, not measured adoption.</p></Card>
      <form onSubmit={(e) => { e.preventDefault(); if (!draft.title.trim()) return; setItems([...items, { id: crypto.randomUUID(), title: draft.title.trim(), impact: draft.impact, reach: draft.reach, urgency: draft.urgency, effort: draft.effort, highRisk: draft.highRisk, estimatedBeneficiaries: draft.beneficiaries }]); setDraft({ ...draft, title: "" }); }} className="grid items-end gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-6">
        <label className="block text-xs font-medium text-ink sm:col-span-6">New request<input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={`${sel} mt-1 block w-full`} placeholder="What should be evaluated?" /></label>
        <Scale label="Impact" v={draft.impact} on={(n) => setDraft({ ...draft, impact: n })} /><Scale label="Reach" v={draft.reach} on={(n) => setDraft({ ...draft, reach: n })} /><Scale label="Urgency / risk" v={draft.urgency} on={(n) => setDraft({ ...draft, urgency: n })} /><Scale label="Effort" v={draft.effort} on={(n) => setDraft({ ...draft, effort: n })} />
        <label className="block text-xs font-medium text-ink">Est. users<input type="number" min={1} value={draft.beneficiaries} onChange={(e) => setDraft({ ...draft, beneficiaries: Math.max(1, +e.target.value) })} className={`${sel} mt-1 block w-full`} /></label>
        <label className="flex items-center gap-2 pb-2 text-xs font-medium text-ink"><input type="checkbox" checked={draft.highRisk} onChange={(e) => setDraft({ ...draft, highRisk: e.target.checked })} className="accent-[#13233f]" />High-risk (bypass queue)</label>
        <div className="sm:col-span-6"><button className={primaryBtn}>Add request</button> <span className="ml-2 text-xs text-muted">Stored only in this browser (localStorage). Never sent to a server.</span></div>
      </form>
      {!ready ? null : items.length === 0 ? <EmptyState title="No requests in your local backlog">There is no shared backlog and no real request data on this site. Add a request above, or draft one from the Requests page, to see how the scoring orders work.</EmptyState> : (
        <Card className="scroll-x"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="label border-b border-line"><th className="p-3 font-normal">#</th><th className="p-3 font-normal">Request</th><th className="p-3 font-normal">I / R / U / E</th><th className="p-3 font-normal">Est. users</th><th className="p-3 font-normal">Score</th><th className="p-3 font-normal">Override (with reason)</th><th className="p-3" /></tr></thead>
          <tbody>{sortItems(items).map((it, n) => (<tr key={it.id} className="border-b border-line align-top last:border-0">
            <td className="num p-3">{n + 1}</td><td className="p-3 text-ink">{it.title}{it.highRisk && <> <Tag tone="amber">High-risk: bypasses queue</Tag></>}</td>
            <td className="num p-3 font-mono text-xs">{it.impact} / {it.reach} / {it.urgency} / {it.effort}</td><td className="num p-3">{it.estimatedBeneficiaries} <span className="text-xs text-muted">(estimate)</span></td>
            <td className="num p-3"><b className="text-ink">{effective(it)}</b>{it.override && <div className="text-xs text-muted">computed {score(it)}</div>}</td>
            <td className="p-3">{it.override ? <div className="text-xs"><div>Set to {it.override.score}: “{it.override.reason}”</div><button className="mt-1 text-blue underline" onClick={() => upd(it.id, { override: undefined })}>Remove override</button></div> :
              <form className="flex flex-wrap gap-1" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const reason = String(f.get("reason") ?? "").trim(); const s = Number(f.get("score")); if (reason && s >= 0 && s <= 5) upd(it.id, { override: { score: s, reason } }); }}>
                <input name="score" type="number" step="0.05" min={0} max={5} aria-label="Override score" className={`${sel} w-16`} required /><input name="reason" aria-label="Override reason" placeholder="Reason (required)" className={`${sel} w-40`} required /><button className="rounded border border-ink px-2 text-xs">Set</button></form>}</td>
            <td className="p-3"><button className="text-xs text-muted underline" onClick={() => setItems(items.filter((i) => i.id !== it.id))}>Remove</button></td></tr>))}</tbody></table></Card>)}
    </div>
  );
}
