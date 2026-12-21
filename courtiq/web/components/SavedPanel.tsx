"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { COMPOSE_LABEL, compose, type ComposeKind, type SavedStory } from "@/lib/stories";
import { copyText } from "./ShareMenu";

interface Props { items: SavedStory[]; onChange: (items: SavedStory[]) => void; onClose: () => void; gameLabel: string; synthetic: boolean; recapOpen: boolean }

export default function SavedPanel({ items, onChange, onClose, gameLabel, synthetic, recapOpen }: Props) {
  const [sel, setSel] = useState<Set<string>>(new Set()); const [kind, setKind] = useState<ComposeKind>("outline");
  const [edited, setEdited] = useState<string | null>(null); const [msg, setMsg] = useState("");
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const chosen = useMemo(() => items.filter((i) => sel.has(i.key)), [items, sel]);
  const pool = chosen.length ? chosen : items;
  const out = useMemo(() => compose(kind, pool, gameLabel, synthetic, recapOpen), [kind, pool, gameLabel, synthetic, recapOpen]);
  useEffect(() => { setEdited(null); }, [kind, out.text]);
  const move = (i: number, d: -1 | 1) => { const a = items.slice(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const text = edited ?? out.text;
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2000); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Saved stories" className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="h-full w-full max-w-xl overflow-y-auto border-l border-ink-600 bg-ink-900 p-5" data-testid="saved-panel">
        <div className="flex items-center gap-3"><h2 className="text-xl font-light">Saved stories</h2><span className="text-sm text-paper-dim">{items.length}</span><button ref={close} onClick={onClose} className="ml-auto border border-ink-600 px-3 py-1.5 text-xs text-paper hover:bg-ink-700">Close</button></div>
        <p className="mt-1 text-xs text-paper-faint">Stored in this browser only. Each saved story is a snapshot from the moment you saved it.</p>
        {items.length === 0 && <p className="mt-6 border border-dashed border-ink-600 p-4 text-sm text-paper-dim">Nothing saved yet. Use Save on a story card.</p>}
        <ol className="mt-4 space-y-2">
          {items.map((s, i) => (
            <li key={s.key} className="flex items-start gap-3 border border-ink-700 bg-ink-800 p-3">
              <input type="checkbox" aria-label={`Select ${s.headline}`} checked={sel.has(s.key)} onChange={(e) => setSel((x) => { const n = new Set(x); e.target.checked ? n.add(s.key) : n.delete(s.key); return n; })} className="mt-1 accent-mint" />
              <div className="min-w-0 flex-1"><div className="text-xs text-paper-faint">{s.stamp} · {s.category.replace("_", " ")}</div><div className="text-sm text-paper">{s.headline}</div></div>
              <div className="flex shrink-0 gap-1 text-xs">
                <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="border border-ink-600 px-2 py-1 disabled:opacity-30">↑</button>
                <button aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="border border-ink-600 px-2 py-1 disabled:opacity-30">↓</button>
                <button onClick={() => { onChange(items.filter((x) => x.key !== s.key)); setSel((x) => { const n = new Set(x); n.delete(s.key); return n; }); }} className="border border-ink-600 px-2 py-1 hover:bg-ink-700">Remove</button>
              </div>
            </li>))}
        </ol>
        {items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs tracking-[0.12em] text-mint">COMPOSE</h3>
            <p className="mt-1 text-xs text-paper-faint">{chosen.length ? `Using ${chosen.length} selected` : "Using all saved stories"}. Templates only combine the saved summaries; no new facts are added.</p>
            <div role="group" aria-label="Composition format" className="mt-2 flex flex-wrap border border-ink-600 text-xs">
              {(Object.keys(COMPOSE_LABEL) as ComposeKind[]).map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={`px-3 py-1.5 ${kind === k ? "bg-paper text-ink-950" : "text-paper-dim hover:bg-ink-700"}`}>{COMPOSE_LABEL[k]}</button>)}
            </div>
            {out.note && <p className="mt-2 text-xs text-signal" role="status">{out.note}</p>}
            <label htmlFor="composed" className="sr-only">Composed text, editable</label>
            <textarea id="composed" data-testid="composed" value={text} onChange={(e) => setEdited(e.target.value)} rows={12} className="mt-2 w-full border border-ink-600 bg-ink-950 p-3 text-sm text-paper" />
            {edited !== null && edited !== out.text && <p className="mt-1 text-xs text-signal">Edited text is not automatically verified.</p>}
            <div className="mt-2 flex items-center gap-2 text-xs">
              <button disabled={!text} onClick={async () => flash((await copyText(text)) ? "Copied" : "Copy failed")} className="bg-mint px-4 py-2 font-medium text-ink-950 disabled:opacity-40">Copy</button>
              <button disabled={!chosen.length} onClick={async () => flash((await copyText(chosen.map((c) => `${c.stamp}: ${c.headline}. ${c.formats.onair}`).join("\n"))) ? "Selected copied" : "Copy failed")} className="border border-ink-600 px-3 py-2 text-paper disabled:opacity-40">Copy selected stories</button>
              <span aria-live="polite" className="text-mint">{msg}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
