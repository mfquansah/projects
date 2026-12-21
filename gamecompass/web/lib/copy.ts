import type { Game, Reason } from "./recommend/types";
import { pretty } from "./intent";
const modeLabel = (g: Game) => (g.specs.includes("Co-op") || g.specs.includes("Local Co-op") || g.specs.includes("Online Co-op") ? "Co-op" : g.specs.includes("Multi-player") || g.specs.includes("Local Multi-Player") || g.specs.includes("Online Multi-Player") ? "Multiplayer" : g.specs.includes("Single-player") ? "Single-player" : null);
/** Up to two short labels, using only genres and play modes the data actually records. */
export function cardLabels(g: Game): string[] { const out = [pretty(g.genres[0] ?? "")].filter(Boolean); const m = modeLabel(g); if (m) out.push(m); return out.slice(0, 2); }
const SPEC: Record<string, string> = { "Co-op": "Supports cooperative play.", "Local Co-op": "Supports same-room cooperative play.", "Online Co-op": "Supports online cooperative play.", "Multi-player": "Supports multiplayer.", "Local Multi-Player": "Supports same-room multiplayer.", "Online Multi-Player": "Supports online multiplayer.", "Single-player": "Plays solo." };
const list = (a: string[]) => a.map((x) => pretty(x).toLowerCase()).slice(0, 2).join(" and ");
/** One short customer-facing reason built only from the recorded reason codes. Detail lives behind "Why this game?". */
export function shortReason(reasons: Reason[], g?: Game): string {
  const r = reasons[0]; if (!r) return "Matches what you're looking for.";
  switch (r.code) {
    case "similar_to_liked": return `Similar to ${r.liked}, which you liked.`;
    case "liked_by_overlapping_players": return `Players who liked ${r.via} also played this.`;
    case "matches_requested_tags": return `Matches your interest in ${list(r.tags)}.`;
    case "verified_spec": return SPEC[r.spec] ?? "Matches your play style.";
    case "documented_notability": return g?.genres[0] ? `A well-known ${pretty(g.genres[0]).toLowerCase()} game.` : "A well-known game to start with.";
    case "popular_in_training_window": return "Popular with players in the review data.";
    case "new_title_content_match": return "A lesser-known title that fits what you asked for.";
  }
}
export const detailLines = (reasons: Reason[], g: Game, notab: boolean): string[] => {
  const out = reasons.map((r) => {
    switch (r.code) {
      case "similar_to_liked": return `Similar to ${r.liked}, which you liked${r.shared_tags.length ? ` (both are tagged ${r.shared_tags.map((t) => pretty(t).toLowerCase()).join(", ")})` : ""}.`;
      case "liked_by_overlapping_players": return `${r.co_count.toLocaleString()} players in the review data who spent 2+ hours in ${r.via} also spent time here.`;
      case "matches_requested_tags": return `Tagged ${r.tags.map((t) => pretty(t).toLowerCase()).join(", ")}, which matches what you asked for.`;
      case "verified_spec": return `${SPEC[r.spec] ?? r.spec} This is recorded for the game, not guessed.`;
      case "documented_notability": return "Shown because it is widely covered on Wikipedia. That is not the same as how many people play it.";
      case "popular_in_training_window": return "Popular in the historical review data. Not personalized.";
      case "new_title_content_match": return "Few players in the review data, so there is less evidence for it than for better-known games.";
    }
  });
  return out;
};
