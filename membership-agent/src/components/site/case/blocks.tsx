import type { Block, Section as SectionData } from "@/content/case-study";

export const DraftBadge = () => (
  <span className="inline-block rounded border border-dashed border-[#b9a06a] bg-[#fbf5e6] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#7a5a12]">
    Draft placeholder
  </span>
);

export const Prose = ({ paragraphs }: { paragraphs: string[] }) => (
  <div className="space-y-3">
    {paragraphs.map((p) => <p key={p} className="max-w-[64ch] text-[#2c3646]">{p}</p>)}
  </div>
);

export const Callout = ({ text }: { text: string }) => (
  <p className="max-w-[60ch] border-l-2 border-blue py-1 pl-[18px] font-display text-[19px] leading-snug tracking-[-0.01em]">{text}</p>
);

export const Bullets = ({ items }: { items: string[] }) => (
  <ul className="max-w-[64ch] space-y-2 text-[#2c3646]">
    {items.map((i) => <li key={i} className="flex gap-3"><span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-ink" />{i}</li>)}
  </ul>
);

const POLICY_TONE = { "Read only": "text-good", "Ask first": "text-warn", Never: "text-bad" } as const;

export const UseCaseRows = ({ rows }: { rows: Extract<Block, { kind: "useCases" }>["rows"] }) => (
  <div className="max-w-[76ch]">
    {rows.map((r, i) => (
      <div key={r.name} className={`grid gap-x-5 gap-y-1 py-3.5 text-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_110px] md:items-baseline ${i ? "border-t border-line" : ""}`}>
        <span className="font-medium">{r.name}</span>
        <span className="text-muted">{r.situation}</span>
        <span className={`font-mono text-[11px] uppercase tracking-[0.05em] md:text-right ${POLICY_TONE[r.policy]}`}>{r.policy}</span>
      </div>
    ))}
  </div>
);

export const DecisionTable = ({ rows }: { rows: Extract<Block, { kind: "decisions" }>["rows"] }) => (
  <div className="max-w-[78ch] overflow-x-auto">
    <table className="w-full min-w-[560px] border-collapse text-sm">
      <thead>
        <tr className="border-b border-ink text-left font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-muted">
          <th className="pb-2 pr-4 font-medium">Decision</th><th className="pb-2 pr-4 font-medium">Alternatives</th><th className="pb-2 font-medium">Why</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.decision} className="border-b border-line align-top">
            <td className="py-3 pr-4 font-medium">{r.decision}</td>
            <td className="py-3 pr-4 text-muted">{r.alternatives}</td>
            <td className="py-3">{r.why}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case "prose": return <Prose paragraphs={b.paragraphs} />;
    case "callout": return <Callout text={b.text} />;
    case "bullets": return <Bullets items={b.items} />;
    case "useCases": return <UseCaseRows rows={b.rows} />;
    case "decisions": return <DecisionTable rows={b.rows} />;
  }
}

export function Section({ s, n }: { s: SectionData; n: number }) {
  return (
    <section id={s.id} className="grid scroll-mt-6 grid-cols-[minmax(0,1fr)] gap-x-4 border-t border-line py-9 md:grid-cols-[48px_minmax(0,1fr)]">
      <p className="pt-2 font-mono text-xs text-blue">{String(n).padStart(2, "0")}</p>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[27px] font-semibold tracking-[-0.02em]">{s.title}</h2>
          {s.draft && <DraftBadge />}
        </div>
        {s.blocks.map((b, i) => <BlockView key={i} b={b} />)}
      </div>
    </section>
  );
}
