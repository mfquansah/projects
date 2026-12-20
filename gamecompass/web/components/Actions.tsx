"use client";
import { actions, type Ctx, type Profile } from "@/lib/store";
const base = "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[15px] font-semibold transition-colors min-h-11";
export function ActionBar({ id, p, ctx, big = false, small = false }: { id: string; p: Profile; ctx: Ctx; big?: boolean; small?: boolean }) {
  const liked = p.liked.includes(id), saved = p.saved.includes(id);
  const pad = big ? "px-5 py-3 text-base" : small ? "!px-3 !gap-1 !text-sm" : "";
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Feedback">
      <button type="button" aria-pressed={liked} onClick={() => actions.like(id, ctx)} className={`${base} ${pad} ${liked ? "bg-violet text-ground border-violet" : "border-line hover:bg-raised"}`}>{liked ? "♥ Liked" : "♡ Like"}</button>
      <button type="button" aria-pressed={saved} onClick={() => actions.save(id, ctx)} className={`${base} ${pad} ${saved ? "bg-raised border-lav text-lav" : "border-line hover:bg-raised"}`}>{saved ? "✓ Saved" : "Save"}</button>
      <button type="button" onClick={() => actions.hide(id, ctx)} className={`${base} ${pad} border-line text-muted hover:bg-raised`}>Not for me</button>
    </div>
  );
}
