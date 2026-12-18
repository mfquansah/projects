import { parseBlocks, splitBold } from "@/lib/markdown";

function Inline({ text }: { text: string }) {
  return <>{splitBold(text).map((s, i) => (s.bold ? <strong key={i} className="font-semibold">{s.text}</strong> : <span key={i}>{s.text}</span>))}</>;
}

/** Renders an assistant reply: paragraphs, lists and bold. */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-3">
      {parseBlocks(text).map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{b.lines.map((l, j) => <span key={j}>{j > 0 && <br />}<Inline text={l} /></span>)}</p>
        ) : b.type === "ul" ? (
          <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((it, j) => <li key={j}><Inline text={it} /></li>)}</ul>
        ) : (
          <ol key={i} className="list-decimal space-y-1 pl-5">{b.items.map((it, j) => <li key={j}><Inline text={it} /></li>)}</ol>
        ),
      )}
    </div>
  );
}
