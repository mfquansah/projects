"use client";
export interface TourStep { title: string; body: string; action: string }
export default function Tour({ step, steps, onNext, onSkip }: { step: number; steps: TourStep[]; onNext: () => void; onSkip: () => void }) {
  const s = steps[step]; if (!s) return null;
  return (
    <aside role="dialog" aria-label="Guided replay" data-testid="tour" className="fixed bottom-4 right-4 z-40 w-[min(22rem,calc(100vw-2rem))] border border-mint bg-ink-900 p-4 shadow-xl">
      <p className="text-xs tracking-[0.12em] text-mint">GUIDED REPLAY · {step + 1} OF {steps.length}</p>
      <h2 className="mt-1 text-lg font-medium">{s.title}</h2>
      <p className="mt-1 text-sm text-paper-dim">{s.body}</p>
      <div className="mt-3 flex gap-2 text-xs"><button onClick={onNext} className="bg-mint px-3 py-1.5 font-medium text-ink-950">{s.action}</button><button onClick={onSkip} className="border border-ink-600 px-3 py-1.5 text-paper-dim hover:bg-ink-700">Exit tour</button></div>
    </aside>
  );
}
