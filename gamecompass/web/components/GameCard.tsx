"use client";
import Link from "next/link";
import { useState } from "react";
import { GameVisual } from "./GameVisual";
import { CoverActions } from "./Actions";
import { actions, type Profile } from "@/lib/store";
import { cardLabels, detailLines, shortReason } from "@/lib/copy";
import { verifiedModes } from "@/lib/text";
import { getMeta } from "@/lib/useRecommender";
import { pretty } from "@/lib/intent";
import type { Game, Recommendation } from "@/lib/recommend/types";

export function Modes({ g }: { g: Game }) {
  const m = verifiedModes(g);
  const meta = getMeta(); const rated = meta.has_ratings ? (g.esrb?.length ? `Rated ${g.esrb.join(" / ")} (ESRB)` : "Rating: not recorded") : null;
  return (<p className="text-sm text-muted">{m.length ? m.map((x) => `✓ ${x}`).join("  ·  ") : "Play modes: not recorded"}{rated && <span className="block">{rated}</span>}<span className="block text-xs opacity-80">Player limits aren’t recorded, so check before you play.</span></p>);
}
/** Compact cover card: artwork, title, two labels, one short reason; fuller detail is one tap away. */
export function GameCard({ g, rec, p, surface, tags = [], eager = false }: { g: Game; rec: Recommendation; p: Profile; surface: string; compact?: boolean; tags?: string[]; eager?: boolean }) {
  const [open, setOpen] = useState(false);
  const ctx = { surface, request_id: undefined, rank: rec.rank, model_version: rec.model_version };
  const notab = getMeta().popularity === "notability";
  const sl = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "_"); const has = new Set([...g.tags, ...g.genres].map(sl));
  const missed = tags.length > 0 && tags.every((t) => !has.has(sl(t)));
  const labels = cardLabels(g);
  return (
    <article className="fade-in group flex min-w-0 flex-col" aria-label={g.title}>
      <div className="relative overflow-hidden rounded-xl ring-1 ring-line transition group-hover:ring-lav/60">
        <Link href={`/game/${g.id}`} className="block" aria-label={`Open ${g.title}`}><GameVisual id={g.id} genre={g.genres[0]} title={g.title} eager={eager} className="aspect-[4/5] w-full" /></Link>
        <CoverActions id={g.id} p={p} ctx={ctx} title={g.title} />
      </div>
      <h3 className="mt-2.5 font-display text-[17px] font-bold leading-snug"><Link href={`/game/${g.id}`} className="hover:underline">{g.title}</Link></h3>
      {labels.length > 0 && <p className="mt-0.5 text-[13px] text-muted">{labels.join(" · ")}</p>}
      <p className="mt-1.5 text-[14px] leading-snug text-lav">{shortReason(rec.reasons, g)}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1.5 self-start text-[13px] text-muted underline-offset-2 hover:text-warm hover:underline">{open ? "Hide details" : "Why this game?"}</button>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg bg-surface p-3 text-[13px] leading-relaxed text-[#C3C9DD]">
          {detailLines(rec.reasons, g, notab).map((l) => <p key={l}>{l}</p>)}
          {missed && <p className="text-warn">It isn’t tagged {tags.map((t) => pretty(t).toLowerCase()).join(" or ")}. It appears because of games you liked.</p>}
          <Modes g={g} />
          {g.platforms && g.platforms.length > 0 && <p className="text-muted">Platforms recorded: {g.platforms.slice(0, 5).join(", ")}. This isn’t cloud-service availability.</p>}
          <div className="flex gap-3 pt-1"><Link href={`/game/${g.id}`} className="underline underline-offset-2">Full details</Link>
            <button type="button" className="text-muted underline underline-offset-2" onClick={() => actions.hide(g.id, ctx)}>Not for me</button></div>
        </div>
      )}
    </article>
  );
}
