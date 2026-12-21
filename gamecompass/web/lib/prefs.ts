import { parseIntent } from "./intent";
import type { Profile } from "./store";
export const GENRES = ["Puzzle", "Strategy", "Adventure", "Role-playing", "Shooter", "Horror", "Racing", "Simulation", "Platformer", "Sports", "Fighting", "Building"];
export const MODES = ["Single-player", "Co-op", "Multiplayer", "Same room"];
/** Saved preferences as request fields. They apply to the home view when no search is active. Genres are soft; play modes are hard. */
export function prefRequest(p: Pick<Profile, "genres" | "modes">, vocab: Set<string>) {
  const tags: string[] = [], specs: string[] = [];
  for (const g of p.genres) tags.push(...parseIntent(g, vocab).tags);
  for (const m of p.modes) specs.push(...parseIntent(m, vocab).anySpecs);
  return { tags: [...new Set(tags)], specs: [...new Set(specs)] };
}
