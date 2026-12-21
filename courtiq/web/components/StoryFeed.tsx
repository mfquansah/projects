"use client";
import { useEffect, useMemo, useState } from "react";
import type { GameEvent } from "@/lib/types";
import { CATEGORY_GLYPH, CATEGORY_LABEL, eventLabel, fmtStamp, type FeedItem } from "@/lib/replay";
import { AUDIENCE_DEFS, AUDIENCE_KEYS, FORMAT_LABEL, buildFormats, describeRelevance, editWarning, lifecycle, statsFor, whyItMatters, type AudienceKey, type FormatKey, type SortKey } from "@/lib/stories";
import ShareMenu, { copyText } from "./ShareMenu";

export interface Ctx { home: string; away: string; synthetic: boolean; events: GameEvent[]; gameLabel: string; gameId: number }

interface Props {
  items: FeedItem[]; detected: number; audience: AudienceKey; onAudience: (a: AudienceKey) => void; category: string | null; categories: string[]; onCategory: (c: string | null) => void;
  sort: SortKey; onSort: (s: SortKey) => void; savedCount: number; onOpenSaved: () => void; selectedId: string | null; onSelect: (id: string | null) => void;
  evidenceId: string | null; onEvidence: (id: string | null) => void; ctx: Ctx; cursorElapsed: number; cursorSeq: number; saved: Set<string>; onToggleSave: (i: FeedItem) => void;
  onExplorer: (i: FeedItem) => void; onGraphic: (i: FeedItem) => void; shareLink: (i: FeedItem) => string | null; linkNote: string;
}

const LIFE_STYLE: Record<string, string> = { New: "bg-mint text-ink-950", Updated: "bg-signal text-ink-950", Developing: "border border-mint text-mint", Completed: "border border-ink-600 text-paper-dim" };

export default function StoryFeed(p: Props) {
  return (
    <section aria-label="Story feed" className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-2xl font-light tracking-tight">Story Engine</h2>
        <span className="text-sm text-paper-dim" aria-live="polite" data-testid="story-count">{p.detected} {p.detected === 1 ? "story" : "stories"} detected</span>
        <button onClick={p.onOpenSaved} className="ml-auto border border-ink-600 px-3 py-1.5 text-xs text-paper hover:bg-ink-700">Saved ({p.savedCount})</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs text-paper-dim">Audience
          <select value={p.audience} onChange={(e) => p.onAudience(e.target.value as AudienceKey)} className="border border-ink-600 bg-ink-800 px-2 py-1.5 text-xs text-paper" data-testid="audience">
            {AUDIENCE_KEYS.map((a) => <option key={a} value={a}>{AUDIENCE_DEFS[a].label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-xs text-paper-dim">Category
          <select value={p.category ?? ""} onChange={(e) => p.onCategory(e.target.value || null)} className="border border-ink-600 bg-ink-800 px-2 py-1.5 text-xs text-paper">
            <option value="">All</option>{p.categories.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-xs text-paper-dim">Sort
          <select value={p.sort} onChange={(e) => p.onSort(e.target.value as SortKey)} className="border border-ink-600 bg-ink-800 px-2 py-1.5 text-xs text-paper" data-testid="sort">
            <option value="relevance">Relevance</option><option value="recency">Most recent</option>
          </select>
        </label>
      </div>
      <p className="mt-2 text-xs text-paper-faint">{AUDIENCE_DEFS[p.audience].hint}</p>
      {p.items.length === 0 && <p className="mt-4 border border-dashed border-ink-600 p-4 text-sm text-paper-dim">No stories have surfaced yet at this point in the game. Press play or step forward.</p>}
      <ol className="mt-4 flex flex-col gap-4">
        {p.items.map((it, i) => <li key={it.story.story_id}><Card it={it} lead={i === 0 && p.sort === "relevance"} p={p} /></li>)}
      </ol>
    </section>
  );
}

function Card({ it, lead, p }: { it: FeedItem; lead: boolean; p: Props }) {
  const { story, snap } = it; const c = snap.copy!; const ctx = p.ctx;
  const expanded = p.selectedId === story.story_id;
  const life = lifecycle(story, snap, p.cursorElapsed);
  const formats = useMemo(() => buildFormats(snap, ctx), [snap, ctx]);
  const stats = statsFor(snap); const quick = AUDIENCE_DEFS[p.audience].format;
  const [copied, setCopied] = useState(false);
  const isSaved = p.saved.has(`${story.story_id}:${snap.as_of_sequence}`) || [...p.saved].some((k) => k.startsWith(`${story.story_id}:`));
  const link = p.shareLink(it);
  const body = quick === "onair" ? c.on_air : quick === "editorial" ? c.studio_note : quick === "social" ? formats.social : null;
  return (
    <article id={`story-${story.story_id}`} data-story={story.story_id} data-expanded={expanded} data-lifecycle={life} aria-label={c.headline}
      className={`scroll-mt-28 ${expanded ? "bg-ink-800 ring-1 ring-mint/60" : lead ? "bg-ink-800" : "bg-ink-900"} p-5`}>
      <header className="flex flex-wrap items-center gap-2 text-xs text-paper-dim">
        <span className={`px-2 py-0.5 text-[11px] font-medium ${LIFE_STYLE[life]}`} data-testid="lifecycle">{life}</span>
        <span className="tracking-wide"><span aria-hidden>{CATEGORY_GLYPH[story.category]}</span> {CATEGORY_LABEL[story.category]}</span>
        <span className="text-paper-faint">· {fmtStamp(snap.period, snap.clock_remaining_s)}</span>
        <span className="ml-auto text-paper-faint">{story.subject.length <= 3 ? story.subject : ""}</span>
      </header>
      <h3 className={`mt-2 font-medium leading-tight tracking-tight text-paper ${lead ? "text-3xl" : "text-xl"}`}>{c.headline}</h3>
      {body && <p className="mt-2 text-[15px] leading-relaxed text-paper-dim">{body}</p>}
      {quick === "analytical" && <p className="mt-2 text-[15px] leading-relaxed text-paper-dim">{c.on_air}</p>}
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="min-w-0"><dt className="truncate text-[11px] tracking-wide text-paper-faint">{s.label}</dt><dd className={`font-mono text-paper ${lead ? "text-2xl" : "text-lg"}`}>{s.value}</dd></div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-paper-faint">{snap.verification?.status === "verified" ? "Numbers verified against the evidence events" : "Verification failed"} · {c.method === "template" ? "template copy" : "AI-assisted copy"}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <button onClick={() => p.onSelect(expanded ? null : story.story_id)} aria-expanded={expanded} className="bg-paper px-3 py-1.5 font-medium text-ink-950 hover:brightness-95">{expanded ? "Collapse" : "Expand story"}</button>
        <button onClick={() => { p.onSelect(story.story_id); p.onEvidence(story.story_id); }} className="border border-ink-600 px-2.5 py-1.5 text-paper hover:bg-ink-700">View evidence</button>
        <button onClick={async () => { if (await copyText(formats[quick])) { setCopied(true); setTimeout(() => setCopied(false), 1800); } }} className="border border-ink-600 px-2.5 py-1.5 text-paper hover:bg-ink-700">{copied ? "Copied" : quick === "social" ? "Copy caption" : quick === "onair" ? "Copy talking point" : "Copy"}</button>
        <button onClick={() => p.onToggleSave(it)} aria-pressed={isSaved} className={`border px-2.5 py-1.5 ${isSaved ? "border-mint bg-mint/15 text-mint" : "border-ink-600 text-paper hover:bg-ink-700"}`}>{isSaved ? "Saved" : "Save"}</button>
        <ShareMenu title={c.headline} text={formats.editorial} caption={formats.social} link={link} linkNote={p.linkNote} onGraphic={() => p.onGraphic(it)} />
      </div>
      {expanded && <Expanded it={it} p={p} formats={formats} />}
    </article>
  );
}

function Expanded({ it, p, formats }: { it: FeedItem; p: Props; formats: Record<FormatKey, string> }) {
  const { story, snap } = it; const ctx = p.ctx;
  const [fmt, setFmt] = useState<FormatKey>(AUDIENCE_DEFS[p.audience].format);
  const key = `${story.story_id}:${snap.as_of_sequence}`;
  const [edits, setEdits] = useState<Partial<Record<FormatKey, string>>>({});
  const [copied, setCopied] = useState(false);
  useEffect(() => { setEdits({}); }, [key]);
  useEffect(() => { setFmt(AUDIENCE_DEFS[p.audience].format); }, [p.audience]);
  const text = edits[fmt] ?? formats[fmt]; const warn = editWarning(formats[fmt], text);
  const why = whyItMatters(snap, ctx.home, ctx.away);
  const byId = useMemo(() => new Map(ctx.events.map((e) => [e.event_id, e])), [ctx.events]);
  const rows = snap.evidence_event_ids.map((id) => byId.get(id)).filter((e): e is GameEvent => !!e && e.sequence <= p.cursorSeq);
  const start = ctx.events[snap.start_sequence];
  const evOpen = p.evidenceId === story.story_id;
  const Sec = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="mt-5"><h4 className="text-xs tracking-[0.12em] text-mint">{title.toUpperCase()}</h4><div className="mt-2">{children}</div></section>;
  return (
    <div data-testid="expanded" className="mt-5 border-t border-ink-600 pt-1 text-sm">
      <Sec title="What happened"><p className="leading-relaxed text-paper">{snap.copy!.studio_note}</p></Sec>
      <Sec title="Why it matters">
        <ul className="space-y-1.5 text-paper-dim">
          <li><b className="font-medium text-paper">Observed.</b> {why.observed}</li>
          <li><b className="font-medium text-paper">Context.</b> {why.context}</li>
          <li><b className="font-medium text-paper">Interpretation.</b> {why.interpretation}</li>
        </ul>
        <p className="mt-2 text-xs text-paper-faint">Relevance: {describeRelevance(snap)}</p>
      </Sec>
      <Sec title="Supporting statistics">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">{statsFor(snap).map((x) => <div key={x.label}><dt className="text-xs text-paper-faint">{x.label}</dt><dd className="text-paper">{x.value}</dd></div>)}</dl>
        <p className="mt-2 text-xs text-paper-faint">Calculated from the source events listed below.</p>
      </Sec>
      <Sec title="Timeline">
        <ol className="space-y-1 border-l border-ink-600 pl-4">
          {start && <li className="text-paper-dim"><span className="font-mono text-paper">{fmtStamp(start.period, start.clock_remaining_s)}</span> Window opens ({start.away_score_after}–{start.home_score_after} {ctx.away}–{ctx.home})</li>}
          {rows.map((e, i) => (
            <li key={e.event_id} className="text-paper-dim"><span className="font-mono text-paper">{fmtStamp(e.period, e.clock_remaining_s)}</span> {e.team_abbr} · {eventLabel(e)}{e.points ? ` (+${e.points})` : ""} <span className="font-mono text-paper-faint">{e.away_score_after}–{e.home_score_after}</span>{i === rows.length - 1 ? <span className="ml-2 text-mint">latest</span> : null}</li>
          ))}
        </ol>
      </Sec>
      <Sec title="Editorial content">
        <div role="tablist" aria-label="Content format" className="inline-flex border border-ink-600">
          {(Object.keys(FORMAT_LABEL) as FormatKey[]).map((f) => <button key={f} role="tab" aria-selected={fmt === f} onClick={() => setFmt(f)} className={`px-3 py-1.5 text-xs ${fmt === f ? "bg-paper text-ink-950" : "text-paper-dim hover:bg-ink-700"}`}>{FORMAT_LABEL[f]}</button>)}
        </div>
        <label className="sr-only" htmlFor={`txt-${story.story_id}`}>{FORMAT_LABEL[fmt]} text, editable</label>
        <textarea id={`txt-${story.story_id}`} data-testid="format-text" value={text} onChange={(e) => setEdits((x) => ({ ...x, [fmt]: e.target.value }))} rows={fmt === "editorial" || fmt === "analytical" ? 9 : 4} className="mt-2 w-full border border-ink-600 bg-ink-900 p-3 text-sm leading-relaxed text-paper" />
        {warn && <p role="status" data-testid="edit-warning" className="mt-1 text-xs text-signal">{warn}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <button onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 1800); } }} className="border border-ink-600 px-2.5 py-1.5 text-paper hover:bg-ink-700">{copied ? "Copied" : "Copy"}</button>
          <button onClick={() => setEdits((x) => ({ ...x, [fmt]: undefined }))} className="border border-ink-600 px-2.5 py-1.5 text-paper-dim hover:bg-ink-700">Reset to verified copy</button>
          <button onClick={() => p.onGraphic(it)} className="border border-ink-600 px-2.5 py-1.5 text-paper hover:bg-ink-700">Preview graphic</button>
        </div>
      </Sec>
      <Sec title="Underlying evidence">
        <details open={evOpen} key={String(evOpen)} className="border border-ink-700 bg-ink-900 p-3" data-testid="evidence">
          <summary className="cursor-pointer text-paper">Calculations, events and source</summary>
          <div className="mt-3 space-y-3 text-xs text-paper-dim">
            <div className="overflow-x-auto"><table className="w-full">
              <caption className="pb-1 text-left text-paper-faint">Supporting events ({rows.length})</caption>
              <thead><tr className="text-left text-paper-faint"><th className="py-1 pr-3 font-normal">When</th><th className="pr-3 font-normal">Event</th><th className="pr-3 text-right font-normal">Pts</th><th className="text-right font-normal">{ctx.away}–{ctx.home}</th></tr></thead>
              <tbody>{rows.map((e) => <tr key={e.event_id} className="border-t border-ink-700"><td className="py-1 pr-3 font-mono whitespace-nowrap">{fmtStamp(e.period, e.clock_remaining_s)}</td><td className="pr-3 text-paper">{e.team_abbr} · {eventLabel(e)}</td><td className="pr-3 text-right font-mono">{e.points ?? ""}</td><td className="text-right font-mono text-paper">{e.away_score_after}–{e.home_score_after}</td></tr>)}</tbody>
            </table></div>
            <p><b className="font-medium text-paper">Calculated.</b> {Object.entries(snap.facts).filter(([k]) => !["n_scoring_events"].includes(k)).map(([k, v]) => `${k.replace(/_/g, " ")}: ${String(v)}`).join(" · ")}</p>
            <p><b className="font-medium text-paper">Why it ranked here.</b> {snap.why}</p>
            <p><b className="font-medium text-paper">Source and quality.</b> {ctx.synthetic ? "Synthetic demo game (fictional). " : ""}{snap.copy!.method === "template" ? "Deterministic template copy" : "AI-assisted copy"} v{snap.copy!.version} · {snap.verification?.status === "verified" ? "every number recomputed from the evidence events" : "verification failed"} · game {ctx.gameId}, as of event {snap.as_of_sequence}.</p>
            <p><b className="font-medium text-paper">Limits.</b> Describes score and shot events only. No claim about cause, tactics, momentum or the final result.</p>
            <button onClick={() => p.onExplorer(it)} className="border border-ink-600 px-2.5 py-1.5 text-paper hover:bg-ink-700">Show in Data Explorer</button>
          </div>
        </details>
      </Sec>
    </div>
  );
}
