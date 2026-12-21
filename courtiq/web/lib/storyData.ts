import { readFileSync } from "node:fs";
import path from "node:path";
import type { GameFile } from "./types";
import { shareId } from "./stories";

/** Build-time only. Shareable pages exist for the synthetic demo game; real games are never read here. */
export function loadDemo(): GameFile {
  return JSON.parse(readFileSync(path.join(process.cwd(), "public", "demo", "99000001.json"), "utf8")) as GameFile;
}
export function shareables(g: GameFile) {
  const out: { id: string; story: GameFile["stories"][number]; snap: GameFile["stories"][number]["snapshots"][number] }[] = [];
  for (const story of g.stories) for (const snap of story.snapshots) if (snap.eligible && snap.copy) out.push({ id: shareId(story.story_id, snap.as_of_sequence), story, snap });
  return out;
}
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://courtiq-pink.vercel.app";
