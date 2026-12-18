import type { FlowData } from "@/content/types";

/** The customer-journey flow as accessible HTML: five numbered steps, then the approval gate with its two branches. */
export function FlowDiagram({ data }: { data: FlowData }) {
  return (
    <figure aria-label={data.label} className="max-w-[78ch]">
      <ol className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-5">
        {data.steps.map((s, i) => (
          <li key={s.title} className="relative bg-white p-3.5">
            <span className="font-mono text-[11px] text-blue">{i + 1}</span>
            <p className="mt-1 font-display text-[15px] font-semibold">{s.title}</p>
            <p className="mt-1 text-[12.5px] leading-snug text-muted">{s.body}</p>
            {i < data.steps.length - 1 && <span aria-hidden className="absolute -bottom-3 left-1/2 z-10 -translate-x-1/2 bg-white px-1 text-muted sm:-right-2.5 sm:bottom-auto sm:left-auto sm:top-1/2 sm:-translate-y-1/2 sm:translate-x-0 sm:px-0">↓</span>}
          </li>
        ))}
      </ol>
      <div className="mt-5 rounded-lg border border-line bg-white p-4">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-muted">Approval gate</p>
        <p className="mt-1 font-display text-[17px] font-semibold">{data.gate.question}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-blue-soft p-3">
            <p className="text-[12px] font-semibold text-blue">Yes</p>
            <ol className="mt-1 space-y-1 text-[13px]">{data.gate.yes.map((y, i) => <li key={y} className="flex gap-2"><span aria-hidden className="text-muted">{i + 1}.</span>{y}</li>)}</ol>
          </div>
          <div className="rounded-md bg-paper p-3">
            <p className="text-[12px] font-semibold">No</p>
            <p className="mt-1 text-[13px]">{data.gate.no}</p>
          </div>
        </div>
      </div>
    </figure>
  );
}
