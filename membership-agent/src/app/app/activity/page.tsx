import { Disclaimer, MemberSwitcher, PageTitle, resolveMember, Shell } from "@/components/Shell";
import { Card, Divided } from "@/components/ui";

// These tiers are the product's policy (see docs/01-product-definition.md). The approval gate that enforces them is next.
const TIERS = [
  { what: "Analyze spending and alert me", level: "Automatic", tone: "text-good" },
  { what: "Activate benefits and offers", level: "Ask first", tone: "text-warn" },
  { what: "Book or change travel", level: "Ask every time", tone: "text-warn" },
  { what: "Move money or apply for credit", level: "Never", tone: "text-bad" },
];

// Content depends on ?m= (the demo member), so it cannot be prerendered as an instant shell.
export const instant = false;

export default async function Page({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const member = resolveMember((await searchParams).m);
  return (
    <Shell active="activity" member={member.slug}>
      <MemberSwitcher current={member.slug} path="/app/activity" />
      <PageTitle>Activity &amp; Controls</PageTitle>
      <Card className="mt-3">
        <h2 className="text-xl font-semibold">Waiting for you</h2>
        <p className="mt-1 text-sm text-muted">Nothing yet. When your assistant wants to act, it will ask here first.</p>
      </Card>
      <Card className="mt-3">
        <h2 className="text-xl font-semibold">Done by your assistant</h2>
        <p className="mt-1 text-sm text-muted">Approved actions will appear here, each with an Undo.</p>
      </Card>
      <Card className="mt-3">
        <h2 className="text-xl font-semibold">What it can do</h2>
        <Divided>
          {TIERS.map((t) => (
            <div key={t.what} className="flex items-center justify-between gap-3 py-3.5 text-[15px]">
              <span>{t.what}</span><span className={`shrink-0 font-semibold ${t.tone}`}>{t.level}</span>
            </div>
          ))}
        </Divided>
      </Card>
      <Disclaimer />
    </Shell>
  );
}
