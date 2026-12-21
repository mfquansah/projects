/** Shared intelligence layer: one foundation, several experiences. Responsive and text-only so it reads on a phone. */
export default function Diagram() {
  const box = "border border-ink-600 bg-ink-800 p-4";
  return (
    <figure aria-label="Diagram: sports data flows through a shared intelligence layer to three kinds of experience">
      <div className="mx-auto max-w-3xl text-center">
        <div className={`${box} text-lg`}>Sports data</div>
        <div aria-hidden className="py-2 text-2xl text-mint">↓</div>
        <div className="border border-mint bg-ink-900 p-5">
          <div className="text-lg font-medium">Shared intelligence layer</div>
          <div className="mt-1 text-sm text-paper-dim">Normalization · Metrics · Relevance · Evidence</div>
        </div>
        <div aria-hidden className="py-2 text-2xl text-mint">↓</div>
        <div className="grid gap-3 text-left sm:grid-cols-3">
          {[["Broadcasters", "Timely stories"], ["Teams and analysts", "Performance insight"], ["Digital partners", "Reusable capabilities"]].map(([a, b]) => (
            <div key={a} className={box}><div className="font-medium">{a}</div><div className="mt-1 text-sm text-paper-dim">{b}</div></div>))}
        </div>
      </div>
      <figcaption className="mx-auto mt-4 max-w-3xl text-center text-sm text-paper-faint">The prototype implements the shared layer and the broadcaster and analyst experiences. Partner delivery is a vision, not a shipped integration.</figcaption>
    </figure>
  );
}
