"use client";
import { useState } from "react";
import type { GameEvent } from "@/lib/types";
import { eventLabel, fmtStamp, type FeedItem } from "@/lib/replay";
import ScoreChart from "./ScoreChart";

interface Pair { label: string; value: number; color: string }
function pairs(it: FeedItem, home: string, away: string): { title: string; items: Pair[] } | null {
  const f = it.snap.facts as Record<string, any>;
  switch (it.snap.category) {
    case "scoring_run": return { title: "Points during the run", items: [{ label: f.team, value: f.team_points, color: "#6df2c9" }, { label: f.opponent, value: f.opp_points, color: "#98a0d4" }] };
    case "comeback": return { title: "Deficit then and now", items: [{ label: "Largest deficit", value: f.max_deficit, color: "#98a0d4" }, { label: f.current_deficit < 0 ? "Now leading by" : "Deficit now", value: Math.abs(f.current_deficit), color: "#6df2c9" }] };
    case "lead_change": return { title: "Score at the lead change", items: [{ label: f.new_leader, value: f.score_new_leader, color: "#6df2c9" }, { label: f.previous_leader, value: f.score_previous_leader, color: "#98a0d4" }] };
    case "late_pressure": return { title: "Score", items: [{ label: home, value: f.home_score, color: "#f0b429" }, { label: away, value: f.away_score, color: "#4cc2d9" }] };
    case "player_burst": return { title: "Share of team points in the window", items: [{ label: "Player", value: f.player_points, color: "#6df2c9" }, { label: "Team total", value: f.team_points_in_window, color: "#98a0d4" }] };
    default: return null;
  }
}

interface Props {
  events: GameEvent[]; cursor: number; fullTotal: number; home: string; away: string; allFeed: FeedItem[]; selected: FeedItem | null;
  highlight: { start: number; end: number } | null; onSeek: (t: number) => void; onSelect: (id: string) => void;
}

export default function ContextPanel(p: Props) {
  const [view, setView] = useState<"focus" | "full">("focus");
  const cur = p.events[p.cursor]; const elapsed = cur?.elapsed_s ?? 0;
  const total = view === "full" ? p.fullTotal : Math.min(p.fullTotal, Math.max(600, Math.ceil((elapsed + 120) / 60) * 60));
  const viz = p.selected ? pairs(p.selected, p.home, p.away) : null;
  const max = viz ? Math.max(1, ...viz.items.map((i) => i.value)) : 1;
  const recent = p.events.slice(Math.max(0, p.cursor - 4), p.cursor + 1).filter((e) => e.points).reverse();
  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Game flow">
        <div className="mb-2 flex items-center gap-3">
          <h2 className="text-lg font-light tracking-tight">Game flow</h2>
          <div role="group" aria-label="Timeline range" className="ml-auto inline-flex border border-ink-600">
            {([["focus", "Focus"], ["full", "Full timeline"]] as const).map(([k, l]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)} className={`px-2.5 py-1 text-xs ${view === k ? "bg-paper text-ink-950" : "text-paper-dim hover:bg-ink-700"}`}>{l}</button>)}
          </div>
        </div>
        <ScoreChart events={p.events} cursor={p.cursor} total={total} home={p.home} away={p.away} feed={p.allFeed} selectedId={p.selected?.story.story_id ?? null}
          highlight={p.highlight} nowLabel={cur ? fmtStamp(cur.period, cur.clock_remaining_s) : undefined} onSeek={p.onSeek} onSelect={p.onSelect} />
      </section>
      <section aria-label="Selected story context">
        <h2 className="text-lg font-light tracking-tight">{p.selected ? "Story context" : "Recent scoring"}</h2>
        {p.selected && viz ? (
          <div className="mt-3" data-testid="story-viz">
            <p className="text-xs text-paper-faint">{viz.title}. {p.selected.snap.copy!.headline}</p>
            <ul className="mt-2 space-y-2">
              {viz.items.map((i) => (
                <li key={i.label} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-sm"><span className="truncate text-paper-dim">{i.label}</span>
                  <span className="h-3 bg-ink-800" aria-hidden><span className="block h-3" style={{ width: `${(i.value / max) * 100}%`, background: i.color }} /></span><span className="text-right font-mono text-paper">{i.value}</span></li>))}
            </ul>
          </div>
        ) : (
          <ul className="mt-3 space-y-1.5 text-sm text-paper-dim">
            {recent.length === 0 && <li>No scoring yet.</li>}
            {recent.map((e) => <li key={e.event_id}><span className="font-mono text-paper">{fmtStamp(e.period, e.clock_remaining_s)}</span> {e.team_abbr} · {eventLabel(e)} <span className="font-mono text-paper-faint">{e.away_score_after}–{e.home_score_after}</span></li>)}
            <li className="pt-1 text-xs text-paper-faint">Select a story to see the context behind it.</li>
          </ul>
        )}
      </section>
    </div>
  );
}
