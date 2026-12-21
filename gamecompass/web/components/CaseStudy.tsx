import Link from "next/link";

/** Recruiter-facing summary. Every claim here comes from docs/methodology.md and the committed evaluation reports. */
export function TryIt({ onPuzzle }: { onPuzzle: () => void }) {
  return (
    <section aria-label="Try it in 30 seconds" className="mt-6 rounded-2xl border border-line bg-surface/60 p-4 text-[15px]">
      <p className="font-semibold">Try it in 30 seconds</p>
      <ol className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
        <li><button type="button" onClick={onPuzzle} className="rounded-full border border-line px-4 py-2 hover:bg-raised">1. Ask for “a puzzle game to play with friends”</button></li>
        <li><Link href="/game-night" className="inline-block rounded-full border border-line px-4 py-2 hover:bg-raised">2. Plan a Game Night for 4</Link></li>
        <li><Link href="/behind" className="inline-block rounded-full border border-line px-4 py-2 hover:bg-raised">3. See how it works and what the tests showed</Link></li>
        <li><a href="#about" className="inline-block rounded-full border border-line px-4 py-2 hover:bg-raised">Read the case study ↓</a></li>
      </ol>
    </section>
  );
}

export function CaseStudy() {
  return (
    <section id="about" aria-labelledby="about-h" className="mt-20 border-t border-line pt-12">
      <p className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Portfolio case study</p>
      <h2 id="about-h" className="mt-2 font-display text-3xl font-bold sm:text-4xl">What this is, and what I learned</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="space-y-5 text-[17px] leading-relaxed text-muted">
          <div><h3 className="font-semibold text-warm">The problem</h3><p>Game discovery should answer “what should I play, and why?” in plain words, and should not claim more than the data supports. I wanted a product where every recommendation shows its reason and its evidence.</p></div>
          <div><h3 className="font-semibold text-warm">What I built</h3><p>A working recommender with a discovery page, a detail page, feedback actions, a Game Night mode for groups, and a page that explains the results. The ranking logic was written once in Python and ported to TypeScript, and the two are tested against each other.</p></div>
          <div><h3 className="font-semibold text-warm">How it was built</h3><p>Independent prototype built with generative AI under my direction. I set the scope, the rules and the decisions in this section. It is not an Amazon Luna product and does not stream games.</p></div>
        </div>
        <div className="space-y-5 text-[17px] leading-relaxed text-muted">
          <div><h3 className="font-semibold text-warm">Three decisions that mattered</h3>
            <ol className="mt-1 list-decimal space-y-2 pl-5">
              <li><b className="text-warm">Rights before features.</b> The research data has no stated license, so it stays private. The public site uses a separate catalog from Wikidata (CC0) and free-licensed images with credit.</li>
              <li><b className="text-warm">Unknown is never a match.</b> If a game’s co-op or age rating isn’t recorded, Game Night says so and does not guess. Nothing infers that a game is suitable for children.</li>
              <li><b className="text-warm">Test plan fixed before the results.</b> Dates, metrics and seed were frozen first, so I could not tune the test to flatter the model.</li>
            </ol></div>
          <div><h3 className="font-semibold text-warm">What the tests honestly showed</h3>
            <ul className="mt-1 list-disc space-y-2 pl-5">
              <li>On historical Steam data (run privately, not this site), simply recommending popular games matched or beat personalization for returning players, and the confidence intervals overlap.</li>
              <li>The hybrid model scored about zero on brand-new titles. A reserved slot for a content match lifted that from 0 to 0.005, a small gain that costs a slot for known-relevant games.</li>
              <li>This public site is content-only and has not been evaluated offline. Offline results do not establish customer or business impact.</li>
            </ul></div>
          <p><Link href="/behind" className="underline">Full method and results</Link> · <a className="underline" href="https://github.com/mfquansah/gamecompass">Source code</a></p>
        </div>
      </div>
    </section>
  );
}
