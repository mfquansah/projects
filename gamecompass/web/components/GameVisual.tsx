"use client";
import { useState } from "react";
import { GameArt } from "./GameArt";
import { useMedia } from "@/lib/media";

const mono = (t: string) => t.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/**
 * Free-licensed Commons image (kept in its original proportions over a blurred backdrop) with its credit,
 * or, when a game has none, a designed tile with the game's initials. Falls back to the tile if the image fails.
 */
export function GameVisual({ id, genre, title = "", className = "", eager = false, credit = true }: { id: string; genre?: string; title?: string; className?: string; eager?: boolean; credit?: boolean }) {
  const m = useMedia(id); const [failed, setFailed] = useState(false);
  if (!m || failed) {
    return (
      <div className={`relative overflow-hidden ${className}`} role="img" aria-label={title ? `${title}: no artwork available` : "No artwork available"}>
        <GameArt id={id} genre={genre} className="absolute inset-0 h-full w-full" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgba(14,18,32,.55),rgba(14,18,32,.05)_60%)]" />
        <span aria-hidden className="absolute left-3 top-2 font-display text-3xl font-extrabold tracking-tight text-white/90 drop-shadow">{mono(title) || "·"}</span>
      </div>
    );
  }
  const logo = m.kind === "logo"; const alt = title ? `${title} ${logo ? "logo" : "artwork"}` : logo ? "Game logo" : "Game artwork";
  return (
    <div className={`relative overflow-hidden ${logo ? "bg-[#f1ece2]" : "bg-raised"} ${className}`}>
      {!logo && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={m.src} alt="" aria-hidden loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)}
        className={`relative h-full w-full object-contain ${logo ? "p-5" : ""}`} />
      {credit && (
        <span role="link" tabIndex={0} aria-label={`Image credit: ${m.author}, ${m.license}. Opens Wikimedia Commons`}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open(m.page, "_blank", "noopener,noreferrer"); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); window.open(m.page, "_blank", "noopener,noreferrer"); } }}
          className="absolute bottom-1 right-1 block max-w-[92%] cursor-pointer truncate rounded bg-black/60 px-1.5 py-0.5 text-[9px] leading-tight text-white/80 hover:text-white hover:underline"
          title={`${m.author}, ${m.license}${m.trademark ? "; trademark may apply" : ""}. Wikimedia Commons`}>
          {m.author}, {m.license}
        </span>
      )}
    </div>
  );
}
