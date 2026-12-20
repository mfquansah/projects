import type { Game } from "./recommend/types";
import type { Reason } from "./recommend/types";
const MODE_SPECS = ["Single-player", "Multi-player", "Co-op", "Local Co-op", "Local Multi-Player", "Online Co-op", "Online Multi-Player"];
export const verifiedModes = (g: Game) => MODE_SPECS.filter((s) => g.specs.includes(s));
export function reasonLine(reasons: Reason[]): string {
  const r = reasons[0]; if (!r) return "Matches your current preferences.";
  switch (r.code) {
    case "similar_to_liked": return `Similar to a game you liked: ${r.liked}.` + (r.shared_tags.length ? ` Shared: ${r.shared_tags.join(", ")}.` : "");
    case "liked_by_overlapping_players": return `Players who also spent 2+ hours in ${r.via} spent time here (${r.co_count.toLocaleString()} players in the review data).`;
    case "matches_requested_tags": return `Matches what you asked for: ${r.tags.join(", ")}.`;
    case "verified_spec": return `Confirmed in the source data: ${r.spec}.`;
    case "documented_notability": return "Widely documented on Wikipedia. This is not personalised and not a measure of how many people play it.";
    case "popular_in_training_window": return "Popular in the historical review data. Not personalised yet.";
    case "new_title_content_match": return "A less-reviewed title that matches your tags. Little play history, so it carries less evidence.";
  }
}
export const allReasonLines = (reasons: Reason[]) => reasons.slice(1).map((r) => reasonLine([r]));
