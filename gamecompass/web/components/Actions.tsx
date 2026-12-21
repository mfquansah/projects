"use client";
import { useEffect, useState } from "react";
import { actions, type Ctx, type Profile } from "@/lib/store";

const toast = (m: string) => typeof window !== "undefined" && window.dispatchEvent(new CustomEvent("gc-toast", { detail: m }));
/** Small live-region message, e.g. "Saved to your preferences." */
export function Toaster() {
  const [m, setM] = useState("");
  useEffect(() => { let t: ReturnType<typeof setTimeout>; const f = (e: Event) => { setM((e as CustomEvent<string>).detail); clearTimeout(t); t = setTimeout(() => setM(""), 2200); }; window.addEventListener("gc-toast", f); return () => { window.removeEventListener("gc-toast", f); clearTimeout(t); }; }, []);
  return <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-14 z-40 flex justify-center px-4">{m && <span className="rounded bg-raised px-4 py-2 text-sm shadow-lg ring-1 ring-line">{m}</span>}</div>;
}

const Heart = ({ on }: { on: boolean }) => (<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"><path d="M12 20.5S3.5 15.8 3.5 9.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.6c0 6.200-8.500 10.900-8.500 10.900z" /></svg>);
const Mark = ({ on }: { on: boolean }) => (<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"><path d="M6 3h12v18l-6-4-6 4z" /></svg>);
const btn = "grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lav";

/** Icon buttons overlaid on a cover. */
export function CoverActions({ id, p, ctx, title }: { id: string; p: Profile; ctx: Ctx; title: string }) {
  const liked = p.liked.includes(id), saved = p.saved.includes(id);
  return (
    <div className="absolute right-2 top-2 flex gap-1.5" role="group" aria-label={`Actions for ${title}`}>
      <button type="button" aria-pressed={liked} aria-label={liked ? `Remove ${title} from liked games` : `Like ${title}`} onClick={() => { actions.like(id, ctx); if (!liked) toast("Saved to your preferences."); }} className={`${btn} ${liked ? "!bg-violet !text-ground" : ""}`}><Heart on={liked} /></button>
      <button type="button" aria-pressed={saved} aria-label={saved ? `Remove ${title} from saved` : `Save ${title} for later`} onClick={() => { actions.save(id, ctx); if (!saved) toast("Saved for later."); }} className={`${btn} ${saved ? "!bg-lav !text-ground" : ""}`}><Mark on={saved} /></button>
    </div>
  );
}

const base = "inline-flex items-center gap-2 rounded border px-4 py-2 text-[15px] font-semibold transition-colors min-h-11";
export function ActionBar({ id, p, ctx, big = false, small = false }: { id: string; p: Profile; ctx: Ctx; big?: boolean; small?: boolean }) {
  const liked = p.liked.includes(id), saved = p.saved.includes(id);
  const pad = big ? "px-5 py-3 text-base" : small ? "!px-3 !gap-1 !text-sm" : "";
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Feedback">
      <button type="button" aria-pressed={liked} onClick={() => { actions.like(id, ctx); if (!liked) toast("Saved to your preferences."); }} className={`${base} ${pad} ${liked ? "bg-violet text-ground border-violet" : "border-line hover:bg-raised"}`}>{liked ? "♥ Liked" : "♡ Like"}</button>
      <button type="button" aria-pressed={saved} onClick={() => actions.save(id, ctx)} className={`${base} ${pad} ${saved ? "bg-raised border-lav text-lav" : "border-line hover:bg-raised"}`}>{saved ? "✓ Saved" : "Save"}</button>
      <button type="button" onClick={() => actions.hide(id, ctx)} className={`${base} ${pad} border-line text-muted hover:bg-raised`}>Not for me</button>
    </div>
  );
}
