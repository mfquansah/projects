"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EvidenceExport } from "@/lib/types";
import { decide, type Decision, type Requirements } from "@/lib/decision";
import { interpret } from "@/lib/interpret";
import { extractProfile, fetchHints, type Profile } from "@/lib/profile";
import { advise, type Advice, type ToolFit, type Level } from "@/lib/advisor";
import { capLabel, catLabel, kindLabel, isBenchmarked, REGISTRY_DATE } from "@/lib/knowledge";
import AskBox from "./AskBox";
import { Card, Tag } from "./ui";

export const LEVEL: Record<Level, { name: string; short: string; tone: "green" | "blue" | "amber" }> = {
  1: { name: "Level 1 · Directly evaluated", short: "Directly evaluated", tone: "green" },
  2: { name: "Level 2 · Capability-based", short: "Capability-based", tone: "blue" },
  3: { name: "Level 3 · More evidence needed", short: "More evidence needed", tone: "amber" },
};
const FIT_LABEL: Record<ToolFit["fit"], string> = { meets: "Documented to meet your requirements", conditional: "Meets them under stated conditions", unconfirmed: "Could not be confirmed", excluded: "Ruled out by a documented limit" };
const REFINE = [["My data is confidential", "The data is confidential."], ["I have 16 GB of RAM", "My machine has 16 GB of RAM."], ["Cheapest option", "I want the cheapest option."], ["No code", "I do not want to write any code."], ["Must run locally", "It has to run locally and the files must never leave my machine."]] as const;
const ROLE: Record<string, string> = { ai_assists: "The AI assists", software_computes: "Software computes", human: "A person decides", infrastructure: "Infrastructure" };

export default function AdviseView({ data }: { data: EvidenceExport | null }) {
  const [text, setText] = useState(""); const [ready, setReady] = useState(false); const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null); const [req, setReq] = useState<Requirements | null>(null); const [note, setNote] = useState<string | null>(null); const [fu, setFu] = useState("");
  const seq = useRef(0);
  const run = useCallback(async (q: string) => {
    const id = ++seq.current; if (!q.trim()) { setProfile(null); setReq(null); return; }
    setBusy(true); const [hints, it] = await Promise.all([fetchHints(q), interpret(q, [])]); const p = extractProfile(q, hints); if (id !== seq.current) return;
    setProfile(p); setReq(it.requirements); setNote(it.note); setBusy(false);
  }, []);
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("q") ?? ""; setText(q); setReady(true); void run(q); }, [run]);
  const submit = (q: string) => { const u = new URLSearchParams(); if (q) u.set("q", q); history.replaceState(null, "", `/advise/?${u}`); setText(q); void run(q); };
  const refine = (extra: string) => { if (extra.trim()) { submit(`${text.replace(/[.\s]+$/, "")}. ${extra.trim()}`.slice(0, 600)); setFu(""); } };
  // Level 1 applies only to benchmark tasks the request actually names, and only in benchmarked categories.
  const benchTasks = useMemo(() => (profile && req && profile.category && isBenchmarked(profile.category) ? [...req.primary_tasks, ...req.secondary_tasks] : []), [profile, req]);
  const adv: Advice | null = useMemo(() => (profile ? advise(profile, { benchmarkTasks: benchTasks }) : null), [profile, benchTasks]);
  const decision: Decision | null = useMemo(() => (data && req && benchTasks.length ? decide(data, req) : null), [data, req, benchTasks]);
  if (!ready) return <div className="min-h-[40vh]" aria-busy="true" />;

  return (
    <div className="space-y-8">
      <section aria-labelledby="ask" className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        <h1 id="ask" className="text-[26px] font-medium text-ink sm:text-[30px]">The right AI for the right job.</h1>
        <div className="mt-4"><AskBox initial={text} compact={!!adv} onSubmit={submit} /></div>
      </section>
      {busy && <p role="status" className="text-sm text-muted">Reading your request…</p>}
      {!busy && !adv && <Card className="p-6 text-[15px] text-muted">Your recommendation will appear here, with the evidence level shown for every claim.</Card>}
      {!busy && adv && profile && <Result adv={adv} p={profile} note={note} decision={decision} text={text} fu={fu} setFu={setFu} refine={refine} />}
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) { return <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[13px] text-text">{children}</span>; }

function Result({ adv, p, note, decision, text, fu, setFu, refine }: { adv: Advice; p: Profile; note: string | null; decision: Decision | null; text: string; fu: string; setFu: (s: string) => void; refine: (s: string) => void }) {
  const shown = adv.fits.filter((f) => f.fit !== "excluded");
  const top = shown.filter((f) => f.fit === "meets" || f.fit === "conditional");
  const compare = shown.slice(0, 7); const mandatory = p.requirements.filter((r) => r.mandatory);
  return (
    <>
      <section aria-label="Your request" className="text-[15px]">
        <div className="flex flex-wrap items-center gap-2"><span className="text-muted">Understood as:</span>
          <Chip>{p.category ? catLabel(p.category) : "Category unclear"}</Chip>{p.secondary.map((s) => <Chip key={s}>+ {catLabel(s)}</Chip>)}{p.volumeText && <Chip>{p.volumeText}</Chip>}
          {p.privacy && <Chip>{p.privacy === "local_required" ? "Must stay on your hardware" : "Confidential data"}</Chip>}{p.expertise === "non_technical" && <Chip>No code</Chip>}{p.cost && <Chip>Lowest cost</Chip>}{p.timeLimit && <Chip>{p.timeLimit}</Chip>}
          {mandatory.length > 0 && <span className="text-xs text-muted">Mandatory: {mandatory.map((r) => (r.anyOf ? "a documented privacy control" : capLabel(r.id).toLowerCase())).join("; ")}</span>}</div>
        <p className="mt-1 text-xs text-muted">{note ?? "Interpreted by AI where available; the recommendation itself comes from documented rules."}</p>
        {p.assumptions.map((a) => <p key={a.text} role="note" className="mt-2 rounded border border-amber/30 bg-amber-bg px-3 py-2 text-sm text-amber"><b>Assumption:</b> {a.text} If that is wrong, edit your request above.</p>)}
      </section>

      <section aria-labelledby="rec" className="rounded-lg border-2 border-ink bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2" id="rec"><span className="label">Recommendation</span>{adv.levels.map((l) => <Tag key={l} tone={LEVEL[l].tone}>{LEVEL[l].name}</Tag>)}</div>
        <p className="mt-3 text-[24px] font-medium leading-snug text-ink sm:text-[28px]">{adv.headline}</p>
        {adv.notes.map((n) => <p key={n} className="mt-3 max-w-prose text-[15px] leading-relaxed">{n}</p>)}
        <p className="mt-4 rounded bg-sunken px-3 py-2 text-sm text-muted">Evidence levels describe where each claim comes from. They are not probabilities or quality scores. Knowledge base last built {REGISTRY_DATE}.</p>
      </section>

      {decision && adv.kind === "level1" && <section aria-labelledby="l1" className="rounded-lg border border-line bg-surface p-5"><div className="flex flex-wrap items-center gap-2"><h2 id="l1" className="text-lg font-medium text-ink">What AgentBench measured</h2><Tag tone="green">{LEVEL[1].name}</Tag></div>
        <p className="mt-2 max-w-prose text-[16px] leading-relaxed">{decision.headline}. {decision.reason}</p><p className="mt-2 max-w-prose text-[15px] text-muted">{decision.limitation}</p>
        <p className="mt-3 text-sm"><Link className="text-blue underline" href={`/find/?q=${encodeURIComponent(text)}`}>See the full evaluated comparison, metrics and run records</Link></p></section>}

      {adv.workflow && <section aria-labelledby="wf" className="rounded-lg border border-line bg-surface p-5"><h2 id="wf" className="text-lg font-medium text-ink">{adv.workflow.title}</h2><div className="mt-1"><Tag tone="amber">Suggested, not evaluated</Tag></div>
        <ol className="mt-3 space-y-3">{adv.workflow.steps.map((s) => <li key={s.n} className="grid grid-cols-[28px_1fr] gap-x-2 text-[15px]"><span className="num font-mono text-xs text-muted">{s.n}</span><div>
          <div className="flex flex-wrap items-center gap-2"><b className="font-medium text-ink">{s.title}</b><span className={`rounded px-1.5 py-0.5 text-[11px] ${s.role === "ai_assists" ? "bg-[#dfe8f3] text-blue" : s.role === "software_computes" ? "bg-green-bg text-green" : "bg-sunken text-muted"}`}>{ROLE[s.role]}</span>
            {s.toolId && <Link href={`/tools/${s.toolId}/`} className="text-xs text-blue underline">{s.toolId.replace(/-/g, " ")}</Link>}{s.toolId && s.evidence === "unknown" && <span className="text-xs text-muted">capability not documented here</span>}</div>
          <p className="text-muted">{s.detail}</p></div></li>)}</ol>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{adv.workflow.caveats.map((c) => <li key={c}>{c}</li>)}</ul></section>}

      {shown.length > 0 && <section aria-labelledby="tools"><h2 id="tools" className="mb-3 text-xl font-medium text-ink">Suitable tools</h2>
        {(["meets", "conditional", "unconfirmed"] as const).map((g) => { const list = shown.filter((f) => f.fit === g); if (!list.length) return null; return (
          <div key={g} className="mb-5"><h3 className="label mb-2">{FIT_LABEL[g]}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{list.map((f) => <ToolCard key={f.tool.id} f={f} />)}</div></div>); })}</section>}
      {adv.fits.some((f) => f.fit === "excluded") && <details className="rounded-lg border border-line bg-surface p-4"><summary className="cursor-pointer text-[15px] font-medium text-ink">Ruled out ({adv.fits.filter((f) => f.fit === "excluded").length})</summary>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">{adv.fits.filter((f) => f.fit === "excluded").map((f) => <ToolCard key={f.tool.id} f={f} />)}</div></details>}

      {compare.length > 0 && <section aria-labelledby="cmp" className="rounded-lg border border-line bg-surface p-4 sm:p-5"><h2 id="cmp" className="mb-1 text-lg font-medium text-ink">Compact comparison</h2>
        <p className="mb-3 text-sm text-muted">Only documented facts appear. A dash means the knowledge base does not say, not that the tool lacks it.</p>
        <div className="scroll-x"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-line text-muted"><th className="p-2 font-normal">Tool</th><th className="p-2 font-normal">Evidence</th>{mandatory.map((r) => <th key={r.id} className="p-2 font-normal">{r.anyOf ? "Privacy control" : capLabel(r.id)}</th>)}<th className="p-2 font-normal">Runs</th><th className="p-2 font-normal">Cost</th></tr></thead>
          <tbody>{compare.map((f) => <tr key={f.tool.id} className="border-b border-line last:border-0"><th scope="row" className="p-2 text-left font-medium text-ink"><Link className="underline" href={`/tools/${f.tool.id}/`}>{f.tool.name}</Link></th><td className="p-2">{LEVEL[f.level].short}</td>
            {f.results.map((r) => <td key={r.req.id} className="p-2">{r.status === "unknown" ? <span className="text-muted">—</span> : r.status === "conditional" ? "Conditional" : r.status === "observed" ? "Observed" : "Documented"}</td>)}
            <td className="p-2">{f.tool.environment ?? <span className="text-muted">—</span>}</td><td className="p-2 text-muted">{f.tool.pricing ? "See tool page" : "Unavailable"}</td></tr>)}</tbody></table></div></section>}

      <section aria-labelledby="evl" className="rounded-lg border border-line bg-surface p-5"><h2 id="evl" className="text-lg font-medium text-ink">Evidence and limitations</h2>
        <dl className="mt-3 grid gap-x-4 gap-y-2 text-[15px] sm:grid-cols-[170px_1fr]">{([1, 2, 3] as Level[]).map((l) => <div key={l} className="contents"><dt><Tag tone={LEVEL[l].tone}>{LEVEL[l].name}</Tag></dt><dd className="text-muted">{l === 1 ? "AgentBench ran the tool on a relevant task. The sample is small (3 runs per task) and the result is preliminary." : l === 2 ? "From vendor documentation, with a source link and date. Documentation says what a tool can do, not how well it does it." : "Required facts are missing, or no tool is documented to meet the requirements. Nothing is guessed."}</dd></div>)}</dl>
        {adv.fits.some((f) => f.stale) && <p className="mt-3 text-sm text-amber">Some records are older than the freshness window and should be re-verified before you rely on them.</p>}
        <p className="mt-3 text-sm text-muted"><Link className="text-blue underline" href="/methodology/#knowledge">How the knowledge base is built and reviewed</Link> · <Link className="text-blue underline" href="/tools/">Explore all tools</Link></p></section>

      <section aria-labelledby="next"><h2 id="next" className="mb-3 text-xl font-medium text-ink">Refine your answer</h2>
        {adv.nextQuestions.length > 0 && <ul className="mb-3 list-disc pl-5 text-[15px]">{adv.nextQuestions.map((q) => <li key={q}>{q}</li>)}</ul>}
        <div className="mb-3 flex flex-wrap gap-2">{REFINE.map(([l, v]) => <button key={l} type="button" onClick={() => refine(v)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm hover:border-ink hover:bg-sunken">{l}</button>)}</div>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); refine(fu); }}><label htmlFor="fu" className="sr-only">Add a detail or constraint</label><input id="fu" value={fu} onChange={(e) => setFu(e.target.value)} maxLength={200} placeholder="Add a detail or constraint" className="min-w-0 flex-1 rounded border border-line bg-white px-3 py-2 text-[15px]" /><button className="rounded border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-sunken">Update</button></form></section>

      {adv.evalRequest.suggested && <section aria-labelledby="req" className="rounded-lg border border-line bg-sunken p-5"><h2 id="req" className="text-lg font-medium text-ink">Need stronger evidence?</h2><p className="mt-1 max-w-prose text-[15px]">{adv.evalRequest.reason} Requests are prioritized by frequency, impact, risk, cost and feasibility. Nothing runs automatically, and paid evaluations need owner approval.</p>
        <Link className="mt-3 inline-block rounded bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-[#1d3459]" href={`/request-evaluation/?task=${encodeURIComponent(text.slice(0, 300))}`}>Request an evaluation</Link></section>}
    </>
  );
}

function ToolCard({ f }: { f: ToolFit }) {
  const t = f.tool; const src = [...new Set(Object.values(t.capabilities).map((c) => c.source_url).filter((u): u is string => !!u && u.startsWith("http")))].slice(0, 2);
  return (
    <Card className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-[17px] font-semibold text-ink"><Link href={`/tools/${t.id}/`} className="hover:underline">{t.name}</Link></h4><Tag tone={LEVEL[f.level].tone}>{LEVEL[f.level].short}</Tag></div>
      <p className="mt-0.5 text-xs text-muted">{kindLabel(t.kind)} · {t.provider}</p>
      <p className="mt-2 text-sm text-muted">{f.levelNote}</p>
      {f.strengths.length > 0 && <p className="mt-2 text-[14px]"><b className="font-medium text-ink">Why it fits:</b> {f.strengths.join("; ")}.</p>}
      {f.role !== "both" && f.tool.kind !== "library" && f.results.length > 0 && <p className="mt-1 text-[14px] text-muted">{f.role === "executes" ? "Documented to run code, not documented to work on local files." : "Assists; not documented to run code or work on your files."}</p>}
      {f.unknowns.length > 0 && <p className="mt-2 text-[14px]"><b className="font-medium text-ink">Unknown:</b> {f.unknowns.join("; ")}.</p>}
      {f.limitations.length > 0 && <p className="mt-2 text-[14px]"><b className="font-medium text-ink">Limitations:</b> {f.limitations.join(" ")}</p>}
      <p className="mt-2 text-xs text-muted">{f.stale ? "Needs re-verification. " : ""}Verified {t.last_verified}{src.map((u) => <span key={u}> · <a className="text-blue underline" href={u}>source</a></span>)}</p></Card>
  );
}
