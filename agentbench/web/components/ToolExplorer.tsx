"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TOOLS, TAX, capLabel, catLabel, evidenceLabel, kindLabel, isBenchmarked, type Kind } from "@/lib/knowledge";
import { Card, Tag } from "./ui";

const sel = "rounded border border-line bg-white px-2 py-1.5 text-sm";
export default function ToolExplorer() {
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [kind, setKind] = useState(""); const [cap, setCap] = useState(""); const [ev, setEv] = useState(""); const [env, setEnv] = useState("");
  useEffect(() => { const u = new URLSearchParams(window.location.search); setCat(u.get("category") ?? ""); }, []);
  const list = useMemo(() => TOOLS.filter((t) => (!q || (t.name + " " + t.provider + " " + t.aliases.join(" ")).toLowerCase().includes(q.toLowerCase())) && (!cat || t.categories.includes(cat)) && (!kind || t.kind === kind) && (!cap || !!t.capabilities[cap])
    && (!ev || (ev === "evaluated" ? t.agentbench_evaluated.length > 0 : ev === "documented" ? !t.agentbench_evaluated.length && Object.keys(t.capabilities).length > 0 : Object.keys(t.capabilities).length === 0)) && (!env || t.environment === env)).sort((a, b) => a.name.localeCompare(b.name)), [q, cat, kind, cap, ev, env]);
  return (
    <div className="space-y-5">
      <header><h1 className="text-[32px] font-medium text-ink">Explore tools</h1><p className="mt-1 max-w-prose text-muted">A directory, not a leaderboard. Each profile shows what a vendor documents, what AgentBench has measured, and what is still unknown.</p></header>
      <form className="grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-3 lg:grid-cols-6" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="block text-xs font-medium text-ink sm:col-span-3 lg:col-span-2">Search<input value={q} onChange={(e) => setQ(e.target.value)} className={`${sel} mt-1 block w-full`} placeholder="Name or provider" /></label>
        <label className="block text-xs font-medium text-ink">Category<select value={cat} onChange={(e) => setCat(e.target.value)} className={`${sel} mt-1 block w-full`}><option value="">All</option>{TAX.task_categories.map((c) => <option key={c.id} value={c.id}>{c.label}{isBenchmarked(c.id) ? " (benchmarked)" : ""}</option>)}</select></label>
        <label className="block text-xs font-medium text-ink">Type<select value={kind} onChange={(e) => setKind(e.target.value)} className={`${sel} mt-1 block w-full`}><option value="">All</option>{TAX.tool_kinds.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
        <label className="block text-xs font-medium text-ink">Documented capability<select value={cap} onChange={(e) => setCap(e.target.value)} className={`${sel} mt-1 block w-full`}><option value="">Any</option>{TAX.capabilities.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label className="block text-xs font-medium text-ink">Evaluation status<select value={ev} onChange={(e) => setEv(e.target.value)} className={`${sel} mt-1 block w-full`}><option value="">Any</option><option value="evaluated">Evaluated by AgentBench</option><option value="documented">Documented only</option><option value="none">Nothing documented yet</option></select></label>
        <label className="block text-xs font-medium text-ink">Runs<select value={env} onChange={(e) => setEnv(e.target.value)} className={`${sel} mt-1 block w-full`}><option value="">Any</option><option value="local">Locally</option><option value="cloud">In the cloud</option><option value="both">Both</option></select></label>
      </form>
      <p className="text-sm text-muted" role="status">{list.length} of {TOOLS.length} tools. Filters match only documented facts; a tool with no record for a capability is not shown as having it.</p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{list.map((t) => <li key={t.id}><Card className="h-full p-4"><div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/tools/${t.id}/`} className="text-[17px] font-semibold text-ink hover:underline">{t.name}</Link><Tag tone={t.agentbench_evaluated.length ? "green" : Object.keys(t.capabilities).length ? "blue" : "amber"}>{evidenceLabel(t)}</Tag></div>
        <p className="mt-0.5 text-xs text-muted">{kindLabel(t.kind as Kind)} · {t.provider}</p><p className="mt-2 text-sm">{t.description.text ?? t.description.quote}</p>
        <p className="mt-2 text-xs text-muted">{Object.keys(t.capabilities).length ? Object.keys(t.capabilities).map(capLabel).join(" · ") : "No capabilities recorded yet"}</p><p className="mt-1 text-xs text-muted">{t.categories.map(catLabel).join(", ")}</p></Card></li>)}</ul>
      {list.length === 0 && <p className="text-[15px] text-muted">No tool matches those filters. That can mean nothing is documented for it yet. <Link className="text-blue underline" href="/request-evaluation/">Request an evaluation or addition</Link>.</p>}
    </div>
  );
}
