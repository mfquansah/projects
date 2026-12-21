import type { GameFile, IndexEntry } from "./types";

const get = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));

/** Real games (local builds only) first, then the synthetic demo. Either index may be absent. */
export async function loadCatalog(): Promise<IndexEntry[]> {
  const parts = await Promise.allSettled([get("/games/index.json"), get("/demo/index.json")]);
  return parts.flatMap((p) => (p.status === "fulfilled" ? (p.value.games as IndexEntry[]) : []));
}

/** Tries the real-game path then the demo path; game ids do not overlap (demo ids start at 99000000). */
export async function loadGame(id: string): Promise<GameFile> {
  try { return await get(`/games/${id}.json`); } catch { return await get(`/demo/${id}.json`); }
}

export const dateLabel = (g: { game_date: string; synthetic?: boolean }) => (g.synthetic || g.game_date === "synthetic" ? "synthetic" : g.game_date.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"));
