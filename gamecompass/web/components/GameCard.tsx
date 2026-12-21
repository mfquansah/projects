"use client";
import Link from "next/link";
import { GameVisual } from "./GameVisual";
import { ActionBar } from "./Actions";
import { reasonLine, verifiedModes } from "@/lib/text";
import { getMeta } from "@/lib/useRecommender";
import type { Game, Recommendation } from "@/lib/recommend/types";
import type { Profile } from "@/lib/store";

export function TagNote({ g, tags }: { g: Game; tags: string[] }) {
  if (!tags.length) return null;
  const sl = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "_");
  const has = new Set([...g.tags, ...g.genres].map(sl));
  const miss = tags.filter((t) => !has.has(sl(t)));
  return miss.length === tags.length ? <p className="text-sm text-warn">Not tagged {tags.map((t) => t.replace(/_/g, " ")).join(" or ")} in the source. Shown because of your likes.</p> : null;
}
export function Modes({ g }: { g: Game }) {
  const m = verifiedModes(g);
  const meta = getMeta(); const rated = meta.has_ratings ? (g.esrb?.length ? `Rated ${g.esrb.join(" / ")} (ESRB, ${meta.evidence_phrase})` : "Rating: not recorded") : null;
  return (<p className="text-sm text-muted">{m.length ? m.map((x) => `✓ ${x}`).join("  ·  ") : "Play modes not listed in source"}{rated && <span className="block">{rated}</span>}<span className="block text-xs opacity-80">{meta.has_ratings ? "Player count: not in source data" : "Player count and ratings: not in source data"}</span></p>);
}
export function GameCard({ g, rec, p, surface, compact = false, tags = [] }: { g: Game; rec: Recommendation; p: Profile; surface: string; compact?: boolean; tags?: string[] }) {
  const ctx = { surface, request_id: undefined, rank: rec.rank, model_version: rec.model_version };
  return (
    <article className="fade-in flex flex-col overflow-hidden rounded-3xl border border-line bg-surface" aria-label={g.title}>
      <Link href={`/game/${g.id}`} onClick={() => ({})} className="block" aria-label={`Open ${g.title}`}>
        <GameVisual id={g.id} genre={g.genres[0]} className={compact ? "h-32 w-full" : "h-44 w-full"} />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs font-semibold uppercase tracking-[.1em] text-muted">{[...g.genres.slice(0, 2)].join(" · ")}</p>
        <h3 className="font-display text-2xl font-bold leading-tight"><Link href={`/game/${g.id}`} className="hover:underline">{g.title}</Link></h3>
        <Modes g={g} />
        <p className="text-[15px] leading-snug text-lav">{reasonLine(rec.reasons)}</p>
        <TagNote g={g} tags={tags} />
        <div className="mt-auto pt-2"><ActionBar id={g.id} p={p} ctx={ctx} small={compact} /></div>
      </div>
    </article>
  );
}
