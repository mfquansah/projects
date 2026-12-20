import type { GameEvent, Snapshot, Story } from "./types";

export const REG_PERIOD_S = 720, OT_PERIOD_S = 300, REG_TOTAL_S = 2880;
export const periodStart = (p: number) => REG_PERIOD_S * Math.min(p - 1, 4) + OT_PERIOD_S * Math.max(p - 5, 0);
export const periodLabel = (p: number) => (p <= 4 ? `Q${p}` : `OT${p - 4}`);
export const fmtClock = (rem: number) => `${Math.floor(rem / 60)}:${String(Math.floor(rem % 60)).padStart(2, "0")}`;
export const fmtStamp = (p: number, rem: number) => `${periodLabel(p)} ${fmtClock(rem)}`;

/** Index of the last event with elapsed_s <= t (or -1). Events are sorted by sequence and elapsed_s is non-decreasing. */
export function cursorAt(events: GameEvent[], t: number): number {
  let lo = 0, hi = events.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (events[m].elapsed_s <= t + 1e-9) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans;
}

export const AUDIENCES: Record<string, string[] | null> = {
  All: null,
  Broadcast: ["scoring_run", "lead_change", "comeback", "late_pressure"],
  Team: ["player_burst", "scoring_run", "comeback"],
};
export const CATEGORY_LABEL: Record<string, string> = {
  scoring_run: "Scoring run", lead_change: "Lead change", comeback: "Comeback", player_burst: "Player burst", late_pressure: "Late pressure",
};
export const CATEGORY_GLYPH: Record<string, string> = { scoring_run: "▲", lead_change: "◆", comeback: "↗", player_burst: "●", late_pressure: "■" };

export interface FeedItem { story: Story; snap: Snapshot }

/** Ranked feed at a cursor sequence: the latest eligible snapshot at or before the cursor for each story. Never reads later snapshots. */
export function feedAt(stories: Story[], cursorSeq: number, audience = "All", category: string | null = null): FeedItem[] {
  const allowed = AUDIENCES[audience];
  const out: FeedItem[] = [];
  for (const story of stories) {
    if (story.created_sequence > cursorSeq) continue;
    if (allowed && !allowed.includes(story.category)) continue;
    if (category && story.category !== category) continue;
    let snap: Snapshot | null = null;
    for (const s of story.snapshots) { if (s.as_of_sequence <= cursorSeq && s.eligible) snap = s; }
    if (snap) out.push({ story, snap });
  }
  out.sort((a, b) => (b.snap.scores!.total - a.snap.scores!.total) || (a.story.created_sequence - b.story.created_sequence) || a.story.story_id.localeCompare(b.story.story_id));
  return out;
}

/** Total timeline length shown in replay mode: regulation, extended only once play has actually entered overtime. */
export function visibleTotal(events: GameEvent[], cursor: number): number {
  const p = cursor >= 0 ? events[cursor].period : 1;
  return p <= 4 ? REG_TOTAL_S : periodStart(p) + OT_PERIOD_S;
}

export interface ScorePoint { t: number; margin: number; seq: number }
/** Margin steps (home minus away) for scoring events up to the cursor only. */
export function marginSeries(events: GameEvent[], cursor: number): ScorePoint[] {
  const pts: ScorePoint[] = [{ t: 0, margin: 0, seq: -1 }];
  let prev = 0;
  for (let i = 0; i <= cursor; i++) {
    const e = events[i]; const m = e.home_score_after - e.away_score_after;
    if (m !== prev) { pts.push({ t: e.elapsed_s, margin: m, seq: e.sequence }); prev = m; }
  }
  return pts;
}

export const eventLabel = (e: GameEvent) => {
  const who = e.player_name ?? e.team_abbr ?? "";
  if (e.event_type === "2pt" || e.event_type === "3pt") return `${who} ${e.shot_value}-pt ${e.event_subtype ?? "shot"} ${e.shot_result ?? ""}`.trim();
  if (e.event_type === "freethrow") return `${who} free throw ${e.event_subtype ?? ""} ${e.shot_result ?? ""}`.trim();
  return `${who} ${e.event_type}${e.event_subtype ? " · " + e.event_subtype : ""}`.trim();
};

export const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
