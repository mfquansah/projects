"use client";
import { AUDIENCES, CATEGORY_GLYPH, CATEGORY_LABEL, fmtDur, fmtStamp, type FeedItem } from "@/lib/replay";
import type { Snapshot } from "@/lib/types";

export function chips(s: Snapshot): string[] {
  const f = s.facts as Record<string, any>;
  switch (s.category) {
    case "scoring_run": return [`${f.team_points}–${f.opp_points} run`, `${fmtDur(f.duration_s)} game time`, `${f.team_score_before}-${f.opp_score_before} → ${f.team_score_after}-${f.opp_score_after}`];
    case "lead_change": return [`Lead change #${f.lead_change_number}`, `Prior lead up to ${f.previous_leader_max_lead_last_5min}`];
    case "comeback": return [`Deficit ${f.max_deficit} → ${f.current_deficit}`, `${f.points_cut} pts cut`, `${fmtDur(f.elapsed_since_max_deficit_s)} elapsed`];
    case "player_burst": return [`${f.player_points} of ${f.team_points_in_window} team pts`, `${f.fgm}/${f.fga} FG`, `${f.ftm}/${f.fta} FT`];
    default: return [`Margin ${f.margin}`, `${f.home_score}-${f.away_score}`];
  }
}

interface Props {
  feed: FeedItem[]; selectedId: string | null; audience: string; category: string | null; categories: string[];
  onAudience: (a: string) => void; onCategory: (c: string | null) => void; onSelect: (id: string) => void;
}

export default function Feed({ feed, selectedId, audience, category, categories, onAudience, onCategory, onSelect }: Props) {
  return (
    <section aria-label="Story feed" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Audience" className="inline-flex rounded border border-ink-600 overflow-hidden">
          {Object.keys(AUDIENCES).map((a) => (
            <button key={a} aria-pressed={audience === a} onClick={() => onAudience(a)}
              className={`px-3 py-1.5 text-xs font-medium ${audience === a ? "bg-paper text-ink-950" : "text-paper-dim hover:bg-ink-700"}`}>{a}</button>
          ))}
        </div>
        <label className="text-xs text-paper-dim flex items-center gap-1">Category
          <select value={category ?? ""} onChange={(e) => onCategory(e.target.value || null)} className="bg-ink-800 border border-ink-600 rounded px-2 py-1 text-paper text-xs">
            <option value="">All</option>
            {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </label>
        <span className="ml-auto text-xs text-paper-faint" aria-live="polite">{feed.length} {feed.length === 1 ? "story" : "stories"} so far</span>
      </div>
      {feed.length === 0 && <p className="text-sm text-paper-dim border border-dashed border-ink-600 rounded p-4">No stories have surfaced yet at this point in the game. Press play or step forward.</p>}
      <ol className="flex flex-col gap-2 max-h-[34rem] overflow-y-auto pr-1">
        {feed.map(({ story, snap }, i) => {
          const sel = story.story_id === selectedId;
          return (
            <li key={story.story_id}>
              <article className={`rounded border p-3 ${sel ? "border-signal bg-ink-800" : "border-ink-700 bg-ink-900"}`}>
                <header className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-paper-dim">
                  <span aria-hidden>{CATEGORY_GLYPH[story.category]}</span><span>{CATEGORY_LABEL[story.category]}</span>
                  <span className="text-paper-faint">· as of {fmtStamp(snap.period, snap.clock_remaining_s)}</span>
                  <span className="ml-auto font-mono normal-case tracking-normal text-paper-dim" title="Ranking score (0–1)">#{i + 1} · {snap.scores!.total.toFixed(2)}</span>
                </header>
                <h3 className="mt-1 font-display text-lg leading-snug text-paper">{snap.copy?.headline}</h3>
                <p className="mt-1 text-sm text-paper-dim">{snap.copy?.on_air}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Evidence">
                  {chips(snap).map((c) => <li key={c} className="rounded-sm bg-ink-700 px-2 py-0.5 text-xs font-mono text-paper">{c}</li>)}
                </ul>
                <footer className="mt-2 flex items-center gap-3 text-xs">
                  <button onClick={() => onSelect(story.story_id)} aria-pressed={sel} className="rounded border border-ink-600 px-2.5 py-1 text-paper hover:bg-ink-700">{sel ? "Viewing evidence" : "View evidence"}</button>
                  <span className="text-paper-faint">{snap.copy?.method === "template" ? "Template copy" : "AI-assisted"} · {snap.verification?.status === "verified" ? "numbers verified" : "unverified"}</span>
                </footer>
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
