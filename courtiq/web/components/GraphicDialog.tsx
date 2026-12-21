"use client";
import { useEffect, useRef, useState } from "react";
import { GRAPHIC_DIMS, downloadCanvas, drawStoryGraphic, type GraphicInput, type GraphicSize } from "@/lib/graphic";

export default function GraphicDialog({ input, filename, onClose }: { input: GraphicInput; filename: string; onClose: () => void }) {
  const [size, setSize] = useState<GraphicSize>("landscape");
  const ref = useRef<HTMLCanvasElement>(null); const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (ref.current) drawStoryGraphic(ref.current, input, size); }, [input, size]);
  useEffect(() => { closeRef.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const [w, h] = GRAPHIC_DIMS[size];
  return (
    <div role="dialog" aria-modal="true" aria-label="Story graphic preview" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4">
      <div className="mt-6 w-full max-w-3xl border border-ink-600 bg-ink-900 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-medium">Story graphic</h2>
          <div role="group" aria-label="Graphic size" className="inline-flex border border-ink-600">
            {(["landscape", "square"] as const).map((s) => <button key={s} aria-pressed={size === s} onClick={() => setSize(s)} className={`px-3 py-1.5 text-xs ${size === s ? "bg-paper text-ink-950" : "text-paper-dim hover:bg-ink-700"}`}>{s === "landscape" ? "1200 × 675" : "1080 × 1080"}</button>)}
          </div>
          <button ref={closeRef} onClick={onClose} className="ml-auto border border-ink-600 px-3 py-1.5 text-xs text-paper hover:bg-ink-700">Close</button>
        </div>
        <div className="mt-4 flex justify-center bg-ink-950 p-2"><canvas ref={ref} role="img" aria-label={`Preview: ${input.headline}`} data-testid="graphic-canvas" style={{ width: "100%", maxWidth: size === "square" ? 520 : 760, height: "auto", aspectRatio: `${w} / ${h}` }} /></div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={() => ref.current && downloadCanvas(ref.current, `${filename}-${size}.png`)} className="bg-mint px-5 py-2.5 text-sm font-medium text-ink-950 hover:brightness-110">Download PNG</button>
          <p className="text-xs text-paper-faint">Built from the verified story. {input.synthetic ? "Marked as a synthetic demo game." : ""}</p>
        </div>
      </div>
    </div>
  );
}
