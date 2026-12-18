import Link from "next/link";
import type { Block, Section as SectionData } from "@/content/case-study";
import { DataTable } from "../DataTable";
import { FlowDiagram } from "../FlowDiagram";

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

export const Bullets = ({ intro, items }: { intro?: string; items: string[] }) => (
  <div className="max-w-[64ch] space-y-2 text-[#2c3646]">
  {intro && <p>{intro}</p>}
  <ul className="space-y-2">
    {items.map((i) => <li key={i} className="flex gap-3"><span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-ink" />{i}</li>)}
  </ul>
  </div>
);

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case "prose": return <Prose paragraphs={b.paragraphs} />;
    case "bullets": return <Bullets intro={b.intro} items={b.items} />;
    case "table": return <div className="max-w-[78ch]"><DataTable caption={b.table.caption} columns={b.table.columns} rows={b.table.rows} /></div>;
    case "flow": return <FlowDiagram data={b.flow} />;
    case "action": return <Link href={b.href} className="inline-flex items-center gap-2 rounded-full bg-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1b52a0]">{b.label} <span aria-hidden>→</span></Link>;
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
