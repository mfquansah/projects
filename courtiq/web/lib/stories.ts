import type { GameEvent, Snapshot, Story } from "./types";
import { CATEGORY_LABEL, fmtDur, fmtStamp, type FeedItem } from "./replay";

/* ---------- Audiences: which stories are prioritised and how much context is shown ---------- */
export type AudienceKey = "All" | "Broadcast" | "Journalist" | "Analyst" | "Social";
export type FormatKey = "onair" | "editorial" | "social" | "analytical";

export const FORMAT_LABEL: Record<FormatKey, string> = { onair: "On-air", editorial: "Editorial", social: "Social", analytical: "Analytical" };

export const AUDIENCE_DEFS: Record<AudienceKey, { label: string; categories: string[] | null; weights: Record<string, number>; format: FormatKey; hint: string }> = {
  All: { label: "All", categories: null, weights: {}, format: "onair", hint: "Stories emerge and evolve as the game progresses. Select any story to explore its context, supporting evidence and publishing formats." },
  Broadcast: { label: "Broadcast", categories: ["scoring_run", "lead_change", "comeback", "late_pressure"], weights: { scoring_run: 1.1, lead_change: 1.05, comeback: 1.1, late_pressure: 1.1 }, format: "onair", hint: "Developments and talking points for commentary." },
  Journalist: { label: "Journalist", categories: null, weights: { comeback: 1.15, late_pressure: 1.1, lead_change: 1.05, player_burst: 1.05 }, format: "editorial", hint: "Turning points with fuller narrative and chronology." },
  Analyst: { label: "Team analyst", categories: ["player_burst", "scoring_run", "comeback"], weights: { player_burst: 1.15, scoring_run: 1.1 }, format: "analytical", hint: "Performance signals with supporting detail." },
  Social: { label: "Social", categories: ["scoring_run", "comeback", "player_burst", "late_pressure"], weights: { scoring_run: 1.1, comeback: 1.15, player_burst: 1.1 }, format: "social", hint: "Short, shareable developments." },
};
export const AUDIENCE_KEYS = Object.keys(AUDIENCE_DEFS) as AudienceKey[];

export type SortKey = "relevance" | "recency";

/** Re-rank for an audience. Same snapshots and scores as the engine; audience weights only reorder (documented in methodology). */
export function arrange(items: FeedItem[], audience: AudienceKey, sort: SortKey): FeedItem[] {
  const def = AUDIENCE_DEFS[audience];
  const pool = def.categories ? items.filter((i) => def.categories!.includes(i.story.category)) : items.slice();
  const rel = (i: FeedItem) => i.snap.scores!.total * (def.weights[i.story.category] ?? 1);
  pool.sort(sort === "recency"
    ? (a, b) => b.snap.elapsed_s - a.snap.elapsed_s || rel(b) - rel(a) || a.story.story_id.localeCompare(b.story.story_id)
    : (a, b) => rel(b) - rel(a) || a.story.created_sequence - b.story.created_sequence || a.story.story_id.localeCompare(b.story.story_id));
  return pool;
}

/** Plain-language relevance, from the same four factors the engine scores. Raw numbers stay in the evidence view. */
export function describeRelevance(s: Snapshot): string {
  const sc = s.scores!;
  const impact = sc.impact >= 0.66 ? "large swing" : sc.impact >= 0.33 ? "moderate swing" : "small swing";
  const context = sc.context >= 0.66 ? "high-leverage point in the game" : sc.context >= 0.33 ? "mid-game context" : "early or lopsided context";
  const novelty = sc.novelty >= 0.75 ? "new development" : "similar to a recent story";
  const evidence = sc.evidence >= 0.8 ? "fully evidenced" : "limited evidence";
  return `${impact[0].toUpperCase()}${impact.slice(1)}, ${context}, ${novelty}, ${evidence}.`;
}

/* ---------- Lifecycle ---------- */
export type Lifecycle = "New" | "Developing" | "Updated" | "Completed";
export const LIFE = { NEW_S: 20, UPDATED_S: 20, COMPLETE_S: 90 };
const INSTANT = new Set(["lead_change"]);

/**
 * Computed from the replay prefix only. New: first seen within 20 game-seconds. Updated: a material new snapshot within the last 20 game-seconds.
 * Developing: updated within 90 game-seconds. Completed: no material update for 90 game-seconds (or an instantaneous event past its first 20 seconds).
 */
export function lifecycle(story: Story, snap: Snapshot, cursorElapsed: number): Lifecycle {
  const seen = story.snapshots.filter((s) => s.eligible && s.as_of_sequence <= snap.as_of_sequence);
  const first = seen[0] ?? snap;
  const age = cursorElapsed - snap.elapsed_s, sinceFirst = cursorElapsed - first.elapsed_s;
  if (sinceFirst < LIFE.NEW_S) return "New";
  if (INSTANT.has(story.category)) return "Completed";
  if (age >= LIFE.COMPLETE_S) return "Completed";
  if (seen.length > 1 && age < LIFE.UPDATED_S) return "Updated";
  return "Developing";
}

/* ---------- Supporting statistics, from the snapshot's computed facts ---------- */
export interface Stat { label: string; value: string }
export function statsFor(snap: Snapshot): Stat[] {
  const f = snap.facts as Record<string, any>;
  switch (snap.category) {
    case "scoring_run": {
      const lead = f.team_score_after - f.opp_score_after;
      return [{ label: "Scoring run", value: `${f.team_points}–${f.opp_points}` }, { label: "Duration", value: fmtDur(f.duration_s) }, { label: "Lead", value: lead > 0 ? `+${lead}` : lead < 0 ? `Trail ${-lead}` : "Tied" }];
    }
    case "comeback": return [{ label: "Deficit", value: f.current_deficit < 0 ? `${f.max_deficit} → lead ${-f.current_deficit}` : `${f.max_deficit} → ${f.current_deficit}` }, { label: "Points cut", value: String(f.points_cut) }, { label: "Elapsed", value: fmtDur(f.elapsed_since_max_deficit_s) }];
    case "lead_change": return [{ label: "Lead change", value: `#${f.lead_change_number}` }, { label: "Score", value: `${f.score_new_leader}–${f.score_previous_leader}` }, { label: "Prior leader's peak lead", value: String(f.previous_leader_max_lead_last_5min) }];
    case "player_burst": return [{ label: "Points", value: `${f.player_points} of ${f.team_points_in_window}` }, { label: "FG", value: `${f.fgm}/${f.fga}` }, { label: "FT", value: `${f.ftm}/${f.fta}` }];
    default: return [{ label: "Margin", value: String(f.margin) }, { label: "Score", value: `${f.away_score}–${f.home_score}` }, { label: "Period", value: String(f.period) }];
  }
}
export const statLine = (snap: Snapshot) => statsFor(snap).map((s) => `${s.label} ${s.value}`).join(" · ");

/** The headline stat for graphics. */
export function bigStat(snap: Snapshot): { value: string; label: string } {
  const f = snap.facts as Record<string, any>;
  switch (snap.category) {
    case "scoring_run": return { value: `${f.team_points}–${f.opp_points}`, label: `${f.team} run over ${fmtDur(f.duration_s)}` };
    case "comeback": return { value: String(f.points_cut), label: `points cut from a ${f.max_deficit}-point deficit` };
    case "lead_change": return { value: `${f.score_new_leader}–${f.score_previous_leader}`, label: `${f.new_leader} take the lead` };
    case "player_burst": return { value: String(f.player_points), label: `of ${f.team_points_in_window} team points` };
    default: return { value: String(f.margin), label: `point margin, ${f.leader} ahead` };
  }
}

/* ---------- Why it matters: facts first, then the rule that surfaced it, never causes ---------- */
const RULE: Record<string, string> = {
  scoring_run: "A scoring run is reported when a team outscores its opponent by 8 or more points within 3 minutes of game time.",
  lead_change: "A lead change is reported when the team that was behind goes ahead and the previous leader had led by at least 4 points in the preceding five minutes.",
  comeback: "A comeback is reported when a team has cut a deficit of 10 or more points by at least 8. It is not called complete while that team still trails.",
  late_pressure: "Late pressure is reported when the margin is five points or fewer in the final five minutes of regulation or in overtime.",
  player_burst: "A scoring burst is reported when a player scores at least 10 points and at least half of their team's points within five minutes.",
};
export function whyItMatters(snap: Snapshot, home: string, away: string): { observed: string; context: string; interpretation: string } {
  const m = snap.margin_home;
  const margin = m === 0 ? "The game is tied" : m > 0 ? `${home} lead by ${m}` : `${away} lead by ${-m}`;
  return {
    observed: snap.copy?.on_air ?? "",
    context: `${margin} at ${fmtStamp(snap.period, snap.clock_remaining_s)}.`,
    interpretation: `${RULE[snap.category]} This describes what happened on the scoreboard. It does not explain why, and it makes no claim about momentum, tactics or the final result.`,
  };
}

/* ---------- Content formats: templates over verified facts only ---------- */
export interface FormatCtx { home: string; away: string; synthetic: boolean; events: GameEvent[]; gameLabel: string }
export function scoreAt(ctx: FormatCtx, seq: number) { const e = ctx.events[seq] ?? ctx.events[ctx.events.length - 1]; return { away: e.away_score_after, home: e.home_score_after }; }

export function buildFormats(snap: Snapshot, ctx: FormatCtx): Record<FormatKey, string> {
  const c = snap.copy!; const stamp = fmtStamp(snap.period, snap.clock_remaining_s); const sc = scoreAt(ctx, snap.as_of_sequence);
  const start = ctx.events[snap.start_sequence];
  const tag = ctx.synthetic ? " Synthetic demo game, fictional teams." : "";
  const f = snap.facts as Record<string, any>;
  const lines: string[] = [];
  lines.push(`Category: ${CATEGORY_LABEL[snap.category]}`, `Window: ${start ? fmtStamp(start.period, start.clock_remaining_s) : stamp} to ${stamp}`);
  for (const s of statsFor(snap)) lines.push(`${s.label}: ${s.value}`);
  if (snap.category === "scoring_run") lines.push(`Field goals during the run: ${f.team} ${f.team_fgm}/${f.team_fga}, ${f.opponent} ${f.opp_fgm}/${f.opp_fga} (free throws excluded)`);
  lines.push(`Score at ${stamp}: ${ctx.away} ${sc.away}, ${ctx.home} ${sc.home}`);
  return {
    onair: c.on_air,
    editorial: `${c.headline}\n\n${c.studio_note}\n\nScore at ${stamp}: ${ctx.away} ${sc.away}, ${ctx.home} ${sc.home}. ${CATEGORY_LABEL[snap.category]} detected by rule at that point in the game.${tag}`,
    social: `${c.headline}. ${statLine(snap)}. ${stamp}.${ctx.synthetic ? " Fictional synthetic game." : ""} via CourtIQ`,
    analytical: lines.join("\n"),
  };
}

/** Numbers in edited copy that are not present in the verified copy. Used to warn that an edit has not been checked. */
const nums = (t: string) => new Set((t.match(/\d+(?::\d+)?/g) ?? []));
export function editWarning(original: string, edited: string): string | null {
  if (edited.trim() === original.trim()) return null;
  const o = nums(original); const extra = [...nums(edited)].filter((n) => !o.has(n));
  return extra.length ? `Edited. These figures are not in the verified copy: ${extra.join(", ")}. Edited text is not automatically verified.` : "Edited text is not automatically verified.";
}

/* ---------- Sharing ---------- */
export const shareId = (storyId: string, seq: number) => `${storyId}_${seq}`;
export const sharePath = (storyId: string, seq: number) => `/story/${shareId(storyId, seq)}/`;
export const SHAREABLE_PUBLIC = (synthetic?: boolean) => !!synthetic;

/* ---------- Saved stories and composition ---------- */
export interface SavedStory {
  key: string; storyId: string; seq: number; elapsed: number; stamp: string; category: string; headline: string;
  statLine: string; formats: Record<FormatKey, string>; synthetic: boolean; savedOrder: number;
}
export const HALF_S = 1440;
export type ComposeKind = "halftime" | "recap" | "outline" | "thread";
export const COMPOSE_LABEL: Record<ComposeKind, string> = { halftime: "Halftime report", recap: "Game recap", outline: "Article outline", thread: "Social thread" };

export function compose(kind: ComposeKind, items: SavedStory[], gameLabel: string, synthetic: boolean, recapAllowed: boolean): { text: string; note: string | null } {
  const sorted = items.slice().sort((a, b) => a.elapsed - b.elapsed);
  const tag = synthetic ? "\n\nSynthetic demo game. Fictional teams and players." : "";
  if (kind === "halftime") {
    const use = sorted.filter((s) => s.elapsed <= HALF_S), skipped = sorted.length - use.length;
    return {
      text: `Halftime report: ${gameLabel}\nBased only on events through halftime.\n\n${use.map((s) => `- ${s.stamp}: ${s.headline}. ${s.formats.onair}`).join("\n")}${tag}`,
      note: skipped ? `${skipped} selected ${skipped === 1 ? "story is" : "stories are"} after halftime and ${skipped === 1 ? "was" : "were"} left out.` : null,
    };
  }
  if (kind === "recap") {
    if (!recapAllowed) return { text: "", note: "Open the completed-game recap to compose a full-game recap. Replay mode never uses the completed game." };
    return { text: `Game recap: ${gameLabel}\nThis recap uses the completed game.\n\n${sorted.map((s) => `- ${s.stamp}: ${s.headline}. ${s.formats.onair}`).join("\n")}${tag}`, note: "Uses the completed game." };
  }
  if (kind === "outline") {
    return { text: `Article outline: ${gameLabel}\n\n${sorted.map((s, i) => `${i + 1}. ${s.headline} (${s.stamp})\n   ${s.statLine}`).join("\n")}${tag}`, note: null };
  }
  return { text: sorted.map((s, i) => `${i + 1}/${sorted.length} ${s.formats.social}`).join("\n\n"), note: null };
}
