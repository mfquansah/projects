import { PhonePreview } from "@/components/site/PhonePreview";
import Link from "next/link";

// Dated events from the demo member Michael's synthetic data (today in the demo is Dec 17).
const AHEAD = [
  { d: "Dec 17 · Today", t: "Dining spend reaches $420; the $50 credit is unused", now: true },
  { d: "Dec 31", t: "Monthly dining credit resets" },
  { d: "Jan 5", t: "StreamFlix charges $24.99, up from $14.99" },
  { d: "Jan 9", t: "Lisbon flight; lounge access applies" },
];

const PATHS = [
  { n: "01", title: "Use the app", body: "Ask the assistant a question. Approve or decline what it proposes.", href: "/app", cta: "Launch App" },
  { n: "02", title: "Read the thinking", body: "Why this problem, what I chose to build, and what I left out.", href: "/case-study", cta: "Product Case Study" },
  { n: "03", title: "Inspect the evidence", body: "Every test case and every run, with the failures left in.", href: "/lab", cta: "Evaluation Lab" },
];

export default function Overview() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-6 pt-12 md:px-10 md:pt-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
        <div>
          <p className="eyebrow">Independent product exploration · Concept</p>
          <h1 className="mt-5 text-[clamp(40px,6vw,74px)] font-bold leading-[0.98] tracking-[-0.035em]">
            What if your credit card could <span className="text-blue">think ahead?</span>
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-[#2c3646]">
            A working prototype of a membership assistant that notices what you&apos;re about to miss, such as an unused credit, a price increase or a trip, and asks before it does anything.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/app" className="inline-flex items-center gap-2 rounded-full bg-blue px-6 py-3.5 text-[15px] font-semibold text-white hover:bg-[#1b52a0]">
              Launch App <span aria-hidden>→</span>
            </Link>
            <Link href="/case-study" className="site-link">Read the case study</Link>
            <Link href="/lab" className="site-link">See the evaluation results</Link>
          </div>

          <div className="relative mt-12" aria-label="Look-ahead timeline for the demo member Michael">
            <div className="absolute inset-x-0 top-[34px] hidden border-t border-ink sm:block" aria-hidden />
            <ol className="relative grid gap-x-3 gap-y-6 sm:grid-cols-4">
              {AHEAD.map((a) => (
                <li key={a.d} className="relative pt-0 sm:pt-[52px]">
                  <span aria-hidden className={`absolute left-0 top-[28px] hidden size-[13px] rounded-full border-[1.5px] sm:block ${a.now ? "border-blue bg-blue" : "border-ink bg-paper"}`} />
                  <p className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-muted">{a.d}</p>
                  <p className="mt-0.5 text-[13.5px] font-medium leading-snug">{a.t}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="flex justify-center lg:pt-2"><PhonePreview /></div>
      </section>

      <section className="mx-auto mt-10 max-w-6xl px-5 md:px-10">
        <div className="grid border-t border-line md:grid-cols-3">
          {PATHS.map((p, i) => (
            <div key={p.n} className={`py-7 ${i > 0 ? "border-t border-line md:border-l md:border-t-0 md:pl-7" : "md:pr-7"}`}>
              <p className="font-mono text-xs text-blue">{p.n}</p>
              <h2 className="mb-1.5 mt-2 text-[21px] font-semibold tracking-[-0.01em]">{p.title}</h2>
              <p className="mb-3 max-w-[34ch] text-muted">{p.body}</p>
              <Link href={p.href} className="site-link text-sm">{p.cta}</Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
