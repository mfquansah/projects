"use client";
import { useState } from "react";
import { GameArt } from "./GameArt";
import { useMedia } from "@/lib/media";

/** Free-licensed Commons image with visible attribution when one exists; otherwise the generated tile. Falls back to the tile if the image fails to load. */
export function GameVisual({ id, genre, className = "" }: { id: string; genre?: string; className?: string }) {
  const m = useMedia(id); const [failed, setFailed] = useState(false);
  if (!m || failed) return <GameArt id={id} genre={genre} className={className} />;
  const logo = m.kind === "logo";
  return (
    <div className={`relative overflow-hidden ${logo ? "bg-[#f1ece2]" : "bg-raised"} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.src} alt={logo ? "Game logo" : "Image of the game"} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)}
        className={`h-full w-full ${logo ? "object-contain p-4" : "object-cover"}`} />
      <span role="link" tabIndex={0} aria-label={`Image source and license: ${m.author}, ${m.license}. Opens Wikimedia Commons`}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open(m.page, "_blank", "noopener,noreferrer"); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); window.open(m.page, "_blank", "noopener,noreferrer"); } }}
        className="absolute bottom-1 right-1 block max-w-[92%] cursor-pointer truncate rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] text-white hover:underline"
        title={`${m.author}, ${m.license}${m.trademark ? "; trademark may apply" : ""}. Wikimedia Commons`}>
        {m.kind === "logo" ? "Logo" : "Image"}: {m.author}, {m.license}
      </span>
    </div>
  );
}
