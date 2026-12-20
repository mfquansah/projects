"use client";
import { useEffect, useState } from "react";
import type { GameEvent } from "@/lib/types";
import { CATEGORY_LABEL, eventLabel, fmtStamp, type FeedItem } from "@/lib/replay";

interface Props { item: FeedItem | null; events: GameEvent[]; cursor: number; home: string; away: string; onExplore?: () => void }

export default function Evidence({ item, events, cursor, home, away, onExplore }: Props) {
  const [onAir, setOnAir] = useState(""); const [copied, setCopied] = useState(false);
  const key = item ? `${item.story.story_id}:${item.snap.as_of_sequence}` : "";
  useEffect(() => { setOnAir(item?.snap.copy?.on_air ?? ""); setCopied(false); }, [key]); // eslint-disable-line
  if (!item) return (
    <section aria-label="Story evidence" className="rounded border border-dashed border-ink-600 p-4 text-sm text-paper-dim">
      Select a story and choose <b className="text-paper">View evidence</b> to see the exact events, numbers and copy behind it.
    </section>
  );
  const { story, snap } = item;
  const byId = new Map(events.map((e) => [e.event_id, e]));
  // Evidence is filtered to the replay cursor: nothing after the current point is ever listed.
  const rows = snap.evidence_event_ids.map((id) => byId.get(id)).filter((e): e is GameEvent => !!e && e.sequence <= cursor);
  return (
    <section aria-label="Story evidence" className="rounded border border-ink-700 bg-ink-900 p-4 flex flex-col gap-4">
      <header>
        <p className="text-[11px] uppercase tracking-wider text-paper-dim">{CATEGORY_LABEL[story.category]} · as of {fmtStamp(snap.period, snap.clock_remaining_s)}</p>
        <h2 className="font-display text-xl text-paper mt-0.5">{snap.copy?.headline}</h2>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="onair" className="text-xs uppercase tracking-wider text-paper-dim">On-air talking point (editable)</label>
          <textarea id="onair" value={onAir} onChange={(e) => setOnAir(e.target.value)} rows={4} className="mt-1 w-full rounded border border-ink-600 bg-ink-800 p-2 text-sm text-paper" />
          <div className="mt-1 flex items-center gap-2">
            <button className="rounded border border-ink-600 px-2.5 py-1 text-xs text-paper hover:bg-ink-700" onClick={async () => { await navigator.clipboard?.writeText(onAir); setCopied(true); }}>Copy</button>
            <button className="rounded border border-ink-600 px-2.5 py-1 text-xs text-paper-dim hover:bg-ink-700" onClick={() => setOnAir(snap.copy?.on_air ?? "")}>Reset</button>
            <button className="rounded border border-ink-600 px-2.5 py-1 text-xs text-paper hover:bg-ink-700" onClick={onExplore}>Show in Data Explorer</button>
            <span className="text-xs text-paper-faint" aria-live="polite">{copied ? "Copied" : ""}</span>
          </div>
        </div>
        <div>
          <h3 className="text-xs uppercase tracking-wider text-paper-dim">Studio note</h3>
          <p className="mt-1 text-sm text-paper">{snap.copy?.studio_note}</p>
        </div>
      </div>
      <div className="text-xs text-paper-dim grid gap-1">
        <p><b className="text-paper">Why this surfaced.</b> {snap.why}</p>
        <p><b className="text-paper">Source / quality.</b> {snap.copy?.method === "template" ? "Deterministic template copy" : "AI-assisted copy"} · {snap.verification?.status === "verified" ? "every number recomputed from the evidence events below" : "verification failed"} · {rows.length} supporting events.</p>
        <p><b className="text-paper">Limits.</b> Describes score and shot events only. It makes no claim about cause, tactics or the final result.</p>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Supporting events</caption>
          <thead><tr className="text-left text-[11px] uppercase tracking-wider text-paper-faint"><th className="py-1 pr-3">When</th><th className="pr-3">Event</th><th className="pr-3 text-right">Pts</th><th className="text-right">{away} – {home}</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.event_id} className="border-t border-ink-700">
                <td className="py-1 pr-3 font-mono text-paper-dim whitespace-nowrap">{fmtStamp(e.period, e.clock_remaining_s)}</td>
                <td className="pr-3 text-paper">{e.team_abbr} · {eventLabel(e)}</td>
                <td className="pr-3 text-right font-mono">{e.points ?? ""}</td>
                <td className="text-right font-mono text-paper">{e.away_score_after} – {e.home_score_after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
