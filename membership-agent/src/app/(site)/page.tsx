import { LaunchLink } from "@/components/site/LaunchLink";
import { QrCode } from "@/components/site/QrCode";
import { PhonePreview } from "@/components/site/PhonePreview";
import Link from "next/link";

// Dated events from the demo member Michael's synthetic data (today in the demo is Dec 17).
const AHEAD = [
  { d: "Dec 17 · Today", t: "Dining spend reaches $420; the $50 credit is unused", now: true },
  { d: "Dec 31", t: "Monthly dining credit resets" },
  { d: "Jan 5", t: "StreamFlix charges $24.99, up from $14.99" },
  { d: "Jan 9", t: "Lisbon flight; lounge access applies" },
];

const JOURNEYS = [
  { n: "01", title: "Understand changes in spending", body: "Investigate increases in recurring subscription costs and explore next steps." },
  { n: "02", title: "Get more out of membership", body: "Identify unused benefits and relevant opportunities before they expire." },
  { n: "03", title: "Anticipate upcoming needs", body: "Surface relevant travel benefits based on available transaction information." },
];

export default function Overview() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-6 pt-12 md:px-10 md:pt-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
        <div>
          <p className="eyebrow">Independent product exploration</p>
          <h1 className="mt-5 text-[clamp(40px,6vw,74px)] font-bold leading-[0.98] tracking-[-0.035em]">
            What if your credit card could <span className="text-blue">think ahead?</span>
          </h1>
          <p className="mt-5 text-xl italic text-[#2c3646]">An exploration of proactive, agentic AI in financial services.</p>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[#2c3646]">
            Meridian is an interactive prototype of a membership experience that identifies relevant opportunities from customer activity, explains its recommendations and helps members take action while keeping them in control.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <LaunchLink className="inline-flex items-center gap-2 rounded-md bg-blue px-6 py-3.5 text-[15px] font-semibold text-white hover:bg-[#1b52a0]">
              Experience Meridian <span aria-hidden>→</span>
            </LaunchLink>
            <Link href="/case-study" className="site-link">Read the product case study</Link>
            <Link href="/lab" className="site-link">Explore the Evaluation Lab</Link>
          </div>
          <aside aria-label="Open on your phone" className="mt-7 hidden max-w-[460px] items-center gap-5 border-t border-line pt-6 md:flex">
            <QrCode />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-muted">Best on your phone</p>
              <p className="mt-1.5 text-[15px] font-medium leading-snug">Meridian was designed phone-first.</p>
              <p className="mt-1 text-[13.5px] leading-snug text-muted">Scan this code with your camera to open the app on your mobile.</p>
            </div>
          </aside>

          <div className="relative mt-12" aria-label="Look-ahead timeline for the demo member Michael">
            <p className="eyebrow mb-3">A look ahead for the demo member Michael · synthetic data</p>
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

      <section aria-labelledby="journeys" className="mx-auto mt-10 max-w-6xl px-5 md:px-10">
        <h2 id="journeys" className="eyebrow border-t border-line pt-6">Three everyday customer journeys</h2>
        <div className="grid md:grid-cols-3">
          {JOURNEYS.map((j, i) => (
            <div key={j.n} className={`py-6 ${i > 0 ? "border-t border-line md:border-l md:border-t-0 md:pl-7" : "md:pr-7"}`}>
              <p className="font-mono text-xs text-blue">{j.n}</p>
              <h3 className="mb-1.5 mt-2 text-[21px] font-semibold tracking-[-0.01em]">{j.title}</h3>
              <p className="max-w-[34ch] text-muted">{j.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="how" className="mx-auto mt-10 max-w-6xl px-5 pb-6 md:px-10">
        <div className="grid gap-x-10 gap-y-4 border-t border-line pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <h2 id="how" className="eyebrow">How this was built</h2>
          <div className="max-w-[62ch] space-y-3 text-[#2c3646]">
            <p className="text-[19px] font-medium leading-snug text-ink">Built with AI, guided by product thinking.</p>
            <p>I used generative AI extensively throughout this project, from exploring ideas and designing the experience to writing code, testing and documenting the product.</p>
            <p>My role was to define the product vision, shape the customer experience, make prioritization and design decisions, and critically evaluate what the AI tools produced.</p>
            <p>For me, this project was also an exploration of how AI is changing the craft of product management itself, shortening the distance between an idea and a working product.</p>
            <p>With Meridian itself powered by AI, I was equally interested in how we could evaluate its capabilities, understand its limitations and design for trust. That became the motivation behind the Evaluation Lab.</p>
          </div>
        </div>
      </section>
    </>
  );
}
