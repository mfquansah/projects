import { InvestigateLink } from "@/components/AppShell";
import { Disclaimer, MemberSwitcher, resolveMember } from "@/components/Shell";
import { Banner, Card, Divided } from "@/components/ui";
import { buildDataset } from "@/lib/data/generate";
import { rankOpportunities, type Opportunity } from "@/lib/tools/opportunities";
import { getMember } from "@/lib/tools/query";
import { creditStatus, monthSpendByCategory } from "@/lib/tools/summary";
import Link from "next/link";

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: n % 1 ? 2 : 0 });

const EYEBROW: Record<Opportunity["type"], string> = {
  unused_benefit: "Unused benefit",
  price_change: "Price increase",
  trip_prep: "Upcoming trip",
};

const ASK: Record<Opportunity["type"], string> = {
  unused_benefit: "How can I use my unused credit?",
  price_change: "Why did my subscription go up, and what should I do?",
  trip_prep: "Help me prepare for my trip",
};

const dayWord = (n: number) => (n === 0 ? "today" : n === 1 ? "in 1 day" : `in ${n} days`);

function urgencyLine(o: Opportunity) {
  if (o.type === "unused_benefit") return `Expires ${dayWord(o.urgencyDays)}`;
  if (o.type === "price_change") return `Next charge ${dayWord(o.urgencyDays)}`;
  return `Departs ${dayWord(o.urgencyDays)}`;
}

function Why({ o }: { o: Opportunity }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-blue">Why am I seeing this?</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">{o.why.map((w) => <li key={w}>{w}</li>)}</ul>
    </details>
  );
}

// Content depends on ?m= (the demo member), so it cannot be prerendered as an instant shell.
export const instant = false;

export default async function Home({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const member = resolveMember((await searchParams).m);
  const ds = buildDataset();
  const m = getMember(ds, member.id);
  const opps = rankOpportunities(ds, member.id);
  const [hero, ...rest] = opps;
  const credits = creditStatus(ds, member.id);
  const spend = monthSpendByCategory(ds, member.id).slice(0, 4);
  const maxSpend = Math.max(1, ...spend.map((s) => s.total));
  // Only count value we can actually measure: unused credits. (Trip prep value is an assumption, so it is not summed.)
  const unusedValue = opps.filter((o) => o.type === "unused_benefit").reduce((a, o) => a + o.valueUsd, 0);
  const others = opps.length - opps.filter((o) => o.type === "unused_benefit").length;
  const date = new Date(ds.today + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

  return (
    <>
      <div className="flex items-center justify-between">
        <MemberSwitcher current={member.slug} path="/app" />
        <Link href={{ pathname: "/app/assistant", query: { m: member.slug } }} aria-label="Ask the assistant" className="grid size-10 place-items-center rounded-full bg-white shadow-sm lg:hidden">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        </Link>
      </div>

      <div className="mt-5 flex items-start justify-between">
        <div>
          <p className="text-xl uppercase tracking-wide">{m.name}</p>
          <p className="mt-3 text-[13px] font-bold uppercase tracking-wide">Member since &apos;{String(m.memberSince).slice(2)}</p>
          <p className="mt-1 text-xs text-muted">{date}</p>
        </div>
        <div aria-label={`${m.cardName} ending ${m.last4}`} className="flex h-[74px] w-[116px] flex-col justify-between rounded-xl bg-gradient-to-br from-[#2a6fd0] to-[#14418a] p-2.5 text-white">
          <span className="text-[8px] font-bold tracking-[0.18em]">MERIDIAN</span>
          <span className="flex items-end justify-between"><span className="h-3.5 w-5 rounded-sm bg-white/60" /><span className="text-[9px]">{m.last4}</span></span>
        </div>
      </div>

      <h1 className="mt-6 text-[28px] font-bold leading-tight tracking-tight">Found for you</h1>
      <div className="mt-3">
        <Banner>
          {opps.length === 0
            ? "Nothing needs your attention today. Your assistant will tell you when something does."
            : unusedValue > 0
              ? `Your assistant found ${usd(unusedValue)} in unused value${others ? ` and ${others} other ${others === 1 ? "thing" : "things"} to review` : ""}.`
              : `Your assistant found ${opps.length} ${opps.length === 1 ? "thing" : "things"} to review.`}
        </Banner>
      </div>

      {hero && (
        <Card className="mt-3" aria-label="Top recommendation">
          <p className={`text-xs font-bold ${hero.type === "price_change" ? "text-warn" : "text-blue"}`}>{EYEBROW[hero.type]} · {hero.type === "price_change" ? `+${usd(hero.valueUsd)}/yr` : usd(hero.valueUsd)}</p>
          <h2 className="mt-1.5 text-xl font-semibold leading-snug">{hero.title}</h2>
          <p className="mt-1.5 text-sm leading-snug text-muted">{hero.summary}</p>
          <Why o={hero} />
          <InvestigateLink member={member.slug} q={ASK[hero.type]} className="mt-4 block rounded-full bg-blue px-5 py-3 text-center text-[15px] font-semibold text-white">
            Investigate
          </InvestigateLink>
        </Card>
      )}

      {rest.length > 0 && (
        <Card className="mt-3 !py-2">
          <Divided>
            {rest.map((o) => (
              <div key={o.id} className="py-4">
                <h2 className="text-lg font-semibold leading-snug">{o.title}</h2>
                <p className="mt-0.5 text-sm text-muted">{o.summary}</p>
                <InvestigateLink member={member.slug} q={ASK[o.type]} className="mt-1 block text-sm font-medium text-blue">
                  {urgencyLine(o)} · {o.cta}
                </InvestigateLink>
                <Why o={o} />
              </div>
            ))}
          </Divided>
        </Card>
      )}

      {credits.length > 0 && (
        <Card className="mt-3" aria-label="Your credits">
          <h2 className="text-lg font-semibold">Your credits</h2>
          <ul className="mt-3 space-y-3">
            {credits.map((c) => (
              <li key={c.benefit.id}>
                <div className="flex justify-between text-sm"><span>{c.benefit.name}</span><span className="text-muted">{usd(c.used)} of {usd(c.value)}</span></div>
                <div className="mt-1.5 h-2 rounded-full bg-line" role="progressbar" aria-label={c.benefit.name} aria-valuenow={c.used} aria-valuemin={0} aria-valuemax={c.value}>
                  <div className="h-full rounded-full bg-blue" style={{ width: `${Math.min(100, (c.used / c.value) * 100)}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">This {c.period}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mt-3" aria-label="Spending this month">
        <h2 className="text-lg font-semibold">Spending this month</h2>
        <ul className="mt-3 space-y-3">
          {spend.map((s) => (
            <li key={s.category} className="text-sm">
              <div className="flex justify-between"><span className="capitalize">{s.category}</span><span className="text-muted">{usd(s.total)}</span></div>
              <div className="mt-1.5 h-2 rounded-full bg-line"><div className="h-full rounded-full bg-navy/70" style={{ width: `${(s.total / maxSpend) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      </Card>

      <Disclaimer />
    </>
  );
}
