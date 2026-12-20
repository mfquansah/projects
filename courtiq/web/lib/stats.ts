import type { GameEvent } from "./types";

/** All figures are derived from normalized events, NOT the official box score. Definitions are shown in the UI (DEFINITIONS). */
export interface Line { pts: number; fgm: number; fga: number; tpm: number; tpa: number; ftm: number; fta: number; oreb: number; dreb: number; tov: number }
const blank = (): Line => ({ pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, oreb: 0, dreb: 0, tov: 0 });

export function addEvent(l: Line, e: GameEvent) {
  const made = e.shot_result === "made";
  if (e.event_type === "2pt" || e.event_type === "3pt") { l.fga++; if (made) l.fgm++; if (e.event_type === "3pt") { l.tpa++; if (made) l.tpm++; } }
  else if (e.event_type === "freethrow") { l.fta++; if (made) l.ftm++; }
  else if (e.event_type === "rebound") { if (e.event_subtype === "offensive") l.oreb++; else if (e.event_subtype === "defensive") l.dreb++; }
  else if (e.event_type === "turnover") l.tov++; // one count per turnover event; steal events are separate and not counted here
  if (e.points) l.pts += e.points;
}

export const pct = (m: number, a: number) => (a === 0 ? "—" : `${((100 * m) / a).toFixed(1)}%`);
export const efg = (l: Line) => (l.fga === 0 ? "—" : `${((100 * (l.fgm + 0.5 * l.tpm)) / l.fga).toFixed(1)}%`);
export const reb = (l: Line) => l.oreb + l.dreb;

export function teamLines(events: GameEvent[], home: string, away: string): Record<string, Line> {
  const out: Record<string, Line> = { [home]: blank(), [away]: blank() };
  for (const e of events) if (e.team_abbr && out[e.team_abbr]) addEvent(out[e.team_abbr], e);
  return out;
}

export interface PlayerRow extends Line { id: number; name: string; team: string }
/** Player rows use only events with a player_id. Team rebounds (no player) are excluded from player lines by construction. */
export function playerLines(events: GameEvent[]): PlayerRow[] {
  const m = new Map<number, PlayerRow>();
  for (const e of events) {
    if (e.player_id == null || !e.team_abbr) continue;
    let r = m.get(e.player_id);
    if (!r) { r = { ...blank(), id: e.player_id, name: e.player_name ?? String(e.player_id), team: e.team_abbr }; m.set(e.player_id, r); }
    addEvent(r, e);
  }
  return [...m.values()].filter((r) => r.pts + r.fga + r.fta + reb(r) + r.tov > 0).sort((a, b) => b.pts - a.pts || b.fga - a.fga || a.name.localeCompare(b.name));
}

export function periodPoints(events: GameEvent[], home: string, away: string) {
  const rows = new Map<number, Record<string, number>>();
  for (const e of events) {
    if (!e.points || !e.team_abbr) continue;
    const r = rows.get(e.period) ?? { [home]: 0, [away]: 0 }; r[e.team_abbr] += e.points; rows.set(e.period, r);
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]);
}

/** Lead changes: switches between nonzero leaders; ties do not reset the previous leader; the first lead is not a change. */
export function leadSummary(events: GameEvent[]) {
  let prevLeader = 0, changes = 0, maxHome = 0, maxAway = 0, ties = 0, lastMargin = 0;
  for (const e of events) {
    const m = e.home_score_after - e.away_score_after;
    if (m === lastMargin) continue; lastMargin = m;
    const s = Math.sign(m);
    if (s === 0) ties++;
    if (s !== 0) { if (prevLeader !== 0 && s !== prevLeader) changes++; prevLeader = s; }
    maxHome = Math.max(maxHome, m); maxAway = Math.max(maxAway, -m);
  }
  return { changes, maxHome, maxAway, ties };
}

export type Zone = "Restricted area" | "Paint (non-restricted)" | "Mid-range" | "Corner 3" | "Above-break 3";
export const ZONES: Zone[] = ["Restricted area", "Paint (non-restricted)", "Mid-range", "Corner 3", "Above-break 3"];
/** Zones are our own rules on x,y (tenths of feet, basket at origin): restricted < 4 ft; paint |x|<=80 & y<137.5; corner 3 = 3PT with y<=87.5. */
export function zoneOf(e: GameEvent): Zone | null {
  if (e.x == null || e.y == null) return null;
  if (e.event_type === "3pt") return e.y <= 87.5 ? "Corner 3" : "Above-break 3";
  if (Math.hypot(e.x, e.y) < 40) return "Restricted area";
  if (Math.abs(e.x) <= 80 && e.y < 137.5) return "Paint (non-restricted)";
  return "Mid-range";
}
export function zoneTable(shots: GameEvent[]) {
  return ZONES.map((z) => { const s = shots.filter((e) => zoneOf(e) === z); return { zone: z, fgm: s.filter((e) => e.shot_result === "made").length, fga: s.length }; });
}

export const DEFINITIONS: [string, string][] = [
  ["FG / 3P / FT", "Made/attempted from field-goal and free-throw events. FG includes 2s and 3s and excludes free throws. Percentages show — when there are 0 attempts."],
  ["eFG%", "(FGM + 0.5 × 3PM) / FGA."],
  ["REB", "Rebound events: team total includes team rebounds; player rows count only player-attributed rebounds, so they will not sum to the team figure."],
  ["TOV", "Turnover events. Steal events are separate and not added, to avoid double counting."],
  ["Lead changes", "Switches between nonzero leaders. Ties do not reset the previous leader; the first lead of a game is not a change."],
  ["Zones", "Our own rules on shot coordinates, not the source's zone fields: restricted = within 4 ft of the basket; paint = inside the lane (|x| ≤ 8 ft, y < 13.75 ft) outside the restricted area; corner 3 = 3PT with y ≤ 8.75 ft; other 3PT = above-break; remaining 2PT = mid-range."],
  ["Not official", "Everything here is derived from events and is not the official box score. Minutes, assists, plus/minus and lineups are not shown because the source does not support them reliably."],
];
