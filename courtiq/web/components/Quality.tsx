"use client";
import { useEffect, useRef } from "react";
import type { GameFile } from "@/lib/types";

const LABEL: Record<string, string> = {
  unique_event_ids: "Event IDs are unique", sequence_contiguous: "Sequence is contiguous", period_monotonic: "Periods never go backwards",
  clock_nonincreasing_within_period: "Clock only counts down within a period", clock_in_range_incl_overtime: "Clock within period length (overtime-aware)",
  elapsed_monotonic_with_sequence: "Elapsed time is consistent with event order", scores_nondecreasing: "Scores never decrease", single_side_moves_per_event: "One team scores per event",
  score_delta_equals_points_on_every_event: "Score change equals points on every event", scoring_team_matches_score_side: "Scoring team matches the score that moved",
  recomputed_score_equals_source_score: "Score recomputed from made shots equals source score", game_end_marker_present: "Game-end marker is the last event",
  coords_only_on_field_goals: "Coordinates only on field goals", zero_zero_coords_consistent_with_rim: "Shots at (0,0) are consistent with the rim",
  coords_within_court_extents: "Coordinates within court extents", coord_units_vs_shotDistance_feet: "Coordinate units agree with source shot distance",
  final_score_matches_stats_nba_feed: "Final score matches the second feed", home_away_matches_shotdetail_HTM_VTM: "Home/away matches the shot file",
  fga_count_matches_shotdetail: "Field-goal attempts match the shot file", fgm_count_matches_shotdetail: "Field goals made match the shot file", coords_agree_with_shotdetail: "Coordinates agree with the shot file",
  rebounds_count_matches_stats_feed: "Rebound count matches the second feed", turnovers_count_matches_stats_feed: "Turnover count matches the second feed", stats_feed_event_count_info: "Event counts across feeds (info)",
};

export default function Quality({ game, recap, onClose }: { game: GameFile; recap: boolean; onClose: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const q = game.quality; const src = q.source;
  const failed = q.checks.filter((c) => !c.passed && c.severity !== "info");
  const detail = new Map(q.recap.checks.map((c) => [c.name, c.detail]));
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/60" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Source health" onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto border-l border-ink-600 bg-ink-900 p-5 text-sm">
        <div className="flex items-center justify-between"><h2 className="font-display text-2xl">Source health</h2><button ref={ref} onClick={onClose} className="rounded border border-ink-600 px-2.5 py-1 text-xs hover:bg-ink-700">Close</button></div>
        <p className={`mt-3 rounded border px-3 py-2 ${failed.length ? "border-signal text-paper" : "border-ink-600 text-paper"}`}>{failed.length ? `${failed.length} checks failed.` : `All ${q.checks.length} checks passed for this game.`} Hard failures would block a game from being shown as verified.</p>
        <h3 className="mt-5 text-xs uppercase tracking-wider text-paper-dim">Source and permission</h3>
        <dl className="mt-1 grid gap-1 text-paper-dim">
          <div><dt className="inline text-paper">Dataset: </dt><dd className="inline">{src.dataset}</dd></div>
          <div><dt className="inline text-paper">Version: </dt><dd className="inline font-mono text-xs">{src.commit.slice(0, 10)} · retrieved {src.retrieved}</dd></div>
          <div><dt className="inline text-paper">Rights: </dt><dd className="inline text-signal">{src.rights}</dd></div>
          <div><dt className="inline text-paper">License note: </dt><dd className="inline">{src.license}</dd></div>
        </dl>
        <h3 className="mt-5 text-xs uppercase tracking-wider text-paper-dim">Validation for this game</h3>
        <ul className="mt-1 grid gap-1">
          {q.checks.filter((c) => c.severity !== "info").map((c) => (
            <li key={c.name} className="flex gap-2"><span aria-label={c.passed ? "passed" : "failed"} className={c.passed ? "text-away" : "text-signal"}>{c.passed ? "✓" : "✗"}</span>
              <span className="text-paper-dim">{LABEL[c.name] ?? c.name}{recap && detail.get(c.name) ? <span className="block text-xs text-paper-faint">{detail.get(c.name)}</span> : null}</span></li>
          ))}
        </ul>
        {!recap && <p className="mt-2 text-xs text-paper-faint">Counts and details are full-game figures, so they appear after you open the completed-game recap.</p>}
        {recap && <p className="mt-3 text-xs text-paper-dim">{q.recap.n_events} events · player attributed on {q.recap.player_attribution} · shots located {q.recap.fg_located} · possession IDs not in source.</p>}
        <h3 className="mt-5 text-xs uppercase tracking-wider text-paper-dim">Season-level checks</h3>
        <p className="mt-1 text-paper-dim">{src.season_sweep}</p><p className="mt-1 text-paper-dim">{src.cross_feed}</p>
        <h3 className="mt-5 text-xs uppercase tracking-wider text-paper-dim">Not measured / unavailable</h3>
        <ul className="mt-1 list-disc pl-5 text-paper-dim">{src.unavailable.map((u) => <li key={u}>{u}</li>)}</ul>
        <p className="mt-5 text-xs text-paper-faint">This is a validation report for this prototype, not a measure of product performance.</p>
      </aside>
    </div>
  );
}
