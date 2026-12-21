"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { IndexEntry } from "@/lib/types";

export default function Landing() {
  const [games, setGames] = useState<IndexEntry[] | null>(null);
  useEffect(() => { fetch("/games/index.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => setGames(j.games)).catch(() => setGames([])); }, []);
  const flagship = games?.[0];
  return (
    <main className="mx-auto max-w-[1280px] px-4 pt-16 pb-6">
      <p className="text-xs uppercase tracking-[0.2em] text-paper-dim">CourtIQ · Basketball Intelligence Studio</p>
      <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.05] sm:text-6xl">See the story inside the game.</h1>
      <p className="mt-5 max-w-2xl text-lg text-paper-dim">Turn basketball events into timely, evidence-backed stories and performance insights.</p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {flagship ? (
          <Link href={`/game/?id=${flagship.game_id}`} className="rounded bg-paper px-5 py-3 font-semibold text-ink-950">Explore a game</Link>
        ) : (
          <span className="rounded bg-ink-700 px-5 py-3 font-semibold text-paper-dim" aria-disabled>{games === null ? "Loading…" : "Explore a game"}</span>
        )}
        <Link href="/case-study/" className="text-paper-dim underline underline-offset-4">Case study</Link>
        <Link href="/method/" className="text-paper-dim underline underline-offset-4">How it works</Link>
      </div>

      {games !== null && games.length === 0 && (
        <section className="mt-12 max-w-2xl rounded border border-dashed border-ink-600 p-5 text-sm text-paper-dim" aria-label="No data in this build">
          <h2 className="font-display text-xl text-paper">No game data in this build</h2>
          <p className="mt-2">CourtIQ replays real historical games, and none is included here. The public display rights for the source data have not been cleared, so the real games run only in a local build. Nothing on this site is simulated.</p>
        </section>
      )}
      {!!games?.length && (
        <section className="mt-12" aria-label="Games">
          <h2 className="text-xs uppercase tracking-[0.2em] text-paper-dim">Historical games · results hidden until you open the recap</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {games.map((g) => (
              <li key={g.game_id}>
                <Link href={`/game/?id=${g.game_id}`} className="block rounded border border-ink-700 bg-ink-900 p-4 hover:border-ink-600">
                  <div className="font-display text-2xl">{g.away} @ {g.home}</div>
                  <div className="mt-1 text-sm text-paper-dim">{g.game_date.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3")} · NBA regular season 2024-25</div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
