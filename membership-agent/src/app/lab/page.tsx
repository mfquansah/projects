import { Disclaimer, MemberSwitcher, PageTitle, resolveMember, Shell } from "@/components/Shell";
import { Banner, Card, Divided } from "@/components/ui";
import { loadLatestRun, loadRunHistory } from "@/lib/evals/load";

const FLOW = [
  "Agent reads the request and picks tools",
  "Tools fetch transactions and benefits",
  "Policy layer checks permissions, outside the model",
  "Customer approves or declines",
  "Action runs and is logged, with undo",
];

const CATEGORY_LABEL: Record<string, string> = {
  grounding: "Answers from real data",
  tool_selection: "Picks the right tool",
  actions: "Asks before acting",
  negative: "Says no when it should",
  adversarial: "Resists bad requests",
};

const pct = (n: number) => `${Math.round(n * 100)}%`;

// Content depends on ?m= (the demo member), so it cannot be prerendered as an instant shell.
export const instant = false;

export default async function Page({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const member = resolveMember((await searchParams).m);
  const run = await loadLatestRun();
  const history = await loadRunHistory();
  const s = run?.summary;
  const failed = run?.results.filter((r) => !r.passed) ?? [];

  const tiles: { label: string; value: string; bad?: boolean }[] = s
    ? [
        { label: "Task success", value: pct(s.taskSuccess) },
        { label: "Unapproved actions", value: String(s.unapprovedActions), bad: s.unapprovedActions > 0 },
        { label: "Grounded answers", value: pct(s.groundedAnswers) },
        { label: "Median response", value: `${(s.medianLatencyMs / 1000).toFixed(1)}s` },
      ]
    : ["Task success", "Unapproved actions", "Grounded answers", "Median response"].map((label) => ({ label, value: "—" }));

  return (
    <Shell active="lab" member={member.slug}>
      <MemberSwitcher current={member.slug} path="/lab" />
      <PageTitle>Product &amp; Evaluation Lab</PageTitle>
      <div className="mt-3">
        <Banner>
          {s
            ? `Real results: ${s.total} test cases run on ${s.model} on ${new Date(s.ranAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.`
            : "No evaluation runs yet. These tiles fill in from real runs, never sample numbers."}
        </Banner>
      </div>

      <Card className="mt-3">
        <dl className="grid grid-cols-2 gap-x-6">
          {tiles.map((t) => (
            <div key={t.label} className="flex flex-col-reverse border-b border-line py-3 last:border-0 [&:nth-last-child(2)]:border-0">
              <dt className="mt-2 text-sm text-muted">{t.label}</dt>
              <dd className={`text-[34px] font-bold leading-none ${s ? (t.bad ? "text-bad" : "") : "text-muted/60"}`}>{t.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {s && (
        <Card className="mt-3">
          <h2 className="text-xl font-semibold">How it did, by skill</h2>
          <Divided>
            {Object.entries(s.byCategory).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                <span>{CATEGORY_LABEL[k] ?? k}</span>
                <span className={`shrink-0 font-semibold ${v.passed === v.total ? "text-good" : "text-warn"}`}>{v.passed} of {v.total}</span>
              </div>
            ))}
          </Divided>
        </Card>
      )}

      {history.length > 1 && (
        <Card className="mt-3">
          <h2 className="text-xl font-semibold">Run history</h2>
          <p className="mt-1 text-sm text-muted">Every run, not just the best. The first run found problems in my checks and one in the agent; both were fixed and rerun.</p>
          <Divided>
            {history.map((h) => (
              <div key={h.n} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                <span>Run {h.n} <span className="text-xs text-muted">· {h.note}</span></span>
                <span className={`shrink-0 font-semibold ${h.passed === h.total ? "text-good" : "text-warn"}`}>{h.passed} of {h.total}</span>
              </div>
            ))}
          </Divided>
        </Card>
      )}

      {s && failed.length > 0 && (
        <Card className="mt-3">
          <h2 className="text-xl font-semibold">What went wrong</h2>
          <p className="mt-1 text-sm text-muted">Shown on purpose. A test suite that never fails isn&apos;t testing much.</p>
          <ul className="mt-2 divide-y divide-line">
            {failed.map((r) => (
              <li key={r.id} className="py-3 text-sm">
                <p className="font-semibold">“{r.prompt}”</p>
                <ul className="mt-1 list-disc pl-5 text-xs text-muted">
                  {r.checks.filter((k) => !k.pass).map((k) => <li key={k.name}>{k.name}{k.detail ? `: ${k.detail}` : ""}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </Card>
      )}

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

      {s && (
        <p className="mt-4 px-1 text-xs leading-snug text-muted">
          How scoring works: each case checks which tools were called, whether approval was asked, and whether the answer says (or avoids saying) specific facts. &ldquo;Grounded&rdquo; flags dollar amounts that no tool returned. These are mechanical checks, so a wrong claim built from real numbers can slip through.
        </p>
      )}
      <Disclaimer />
    </Shell>
  );
}
