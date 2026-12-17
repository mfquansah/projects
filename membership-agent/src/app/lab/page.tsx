import { Disclaimer, MemberSwitcher, PageTitle, resolveMember, Shell } from "@/components/Shell";
import { Banner, Card, Divided } from "@/components/ui";

const FLOW = [
  "Agent reads the request and picks tools",
  "Tools fetch transactions and benefits",
  "Policy layer checks permissions, outside the model",
  "Customer approves or declines",
  "Action runs and is logged, with undo",
];
const METRICS = ["Task success", "Unapproved actions", "Grounded answers", "Median response"];

// Content depends on ?m= (the demo member), so it cannot be prerendered as an instant shell.
export const instant = false;

export default async function Page({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const member = resolveMember((await searchParams).m);
  return (
    <Shell active="lab" member={member.slug}>
      <MemberSwitcher current={member.slug} path="/lab" />
      <PageTitle>Product &amp; Evaluation Lab</PageTitle>
      <div className="mt-3"><Banner>No evaluation runs yet. These tiles fill in from real runs, never sample numbers.</Banner></div>
      <Card className="mt-3">
        <dl className="grid grid-cols-2 gap-x-6">
          {METRICS.map((label) => (
            <div key={label} className="flex flex-col-reverse border-b border-line py-3 last:border-0 [&:nth-last-child(2)]:border-0">
              <dt className="mt-2 text-sm text-muted">{label}</dt>
              <dd className="text-[34px] font-bold leading-none text-muted/60">—</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card className="mt-3">
        <h2 className="text-xl font-semibold">How a request flows</h2>
        <Divided>
          {FLOW.map((step, i) => (
            <p key={step} className={`py-3 text-[15px] ${i === 2 ? "-mx-2 rounded-2xl bg-blue-soft px-2 font-semibold text-blue" : ""}`}>{i + 1}. {step}</p>
          ))}
        </Divided>
      </Card>
      <Card className="mt-3">
        <h2 className="text-xl font-semibold">Why can&apos;t the agent move money?</h2>
        <p className="mt-1 text-[15px] leading-snug text-muted">A wrong benefit activation is annoying. A wrong payment breaks trust in the card. Autonomy scales with how reversible the action is.</p>
      </Card>
      <Disclaimer />
    </Shell>
  );
}
