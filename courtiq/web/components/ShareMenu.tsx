"use client";
import { useEffect, useRef, useState } from "react";

interface Props { title: string; text: string; caption: string; link: string | null; linkNote?: string; onGraphic: () => void }

export async function copyText(t: string) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }

export default function ShareMenu({ title, text, caption, link, linkNote, onGraphic }: Props) {
  const [open, setOpen] = useState(false); const [msg, setMsg] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const done = (m: string) => { setMsg(m); setOpen(false); setTimeout(() => setMsg(""), 2200); };
  const canNative = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const item = "block w-full px-3 py-2 text-left text-sm text-paper hover:bg-ink-700 disabled:opacity-50 disabled:hover:bg-transparent";
  const mail = link ? `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${caption}\n\n${link}`)}` : `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
  return (
    <div ref={ref} className="relative inline-block">
      <button aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="border border-ink-600 px-2.5 py-1 text-xs text-paper hover:bg-ink-700">Share</button>
      <span className="sr-only" aria-live="polite">{msg}</span>
      {msg && <span aria-hidden className="absolute left-0 top-full z-30 mt-1 whitespace-nowrap bg-mint px-2 py-1 text-xs text-ink-950">{msg}</span>}
      {open && (
        <div role="menu" aria-label="Share story" className="absolute left-0 top-full z-30 mt-1 w-64 border border-ink-600 bg-ink-900 shadow-xl">
          <button role="menuitem" disabled={!link} onClick={async () => done((await copyText(link!)) ? "Link copied" : "Copy failed")} className={item}>Copy story link{!link && <span className="block text-[11px] text-paper-faint">{linkNote}</span>}</button>
          <button role="menuitem" onClick={async () => done((await copyText(text)) ? "Story text copied" : "Copy failed")} className={item}>Copy story text</button>
          <button role="menuitem" onClick={async () => done((await copyText(caption)) ? "Social caption copied" : "Copy failed")} className={item}>Copy social caption</button>
          <button role="menuitem" onClick={() => { setOpen(false); onGraphic(); }} className={item}>Download story graphic</button>
          {canNative && <button role="menuitem" onClick={async () => { try { await navigator.share({ title, text: caption, ...(link ? { url: link } : {}) }); done("Shared"); } catch { setOpen(false); } }} className={item}>Share via device…</button>}
          <a role="menuitem" href={mail} className={item} onClick={() => setOpen(false)}>Email</a>
        </div>
      )}
    </div>
  );
}
