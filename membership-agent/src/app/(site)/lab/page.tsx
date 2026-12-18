import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RunExplorer, type RunView } from "@/components/site/lab/RunExplorer";
import { Chip, DataTable } from "@/components/site/DataTable";
import { CASE_NOTES, CATEGORY_LABEL, RUN_CONTEXT, RUN_NOTES } from "@/content/lab-notes";
import * as C from "@/content/lab-content";
import { loadAllRuns } from "@/lib/evals/load";
import { observedStats, suiteComposition } from "@/lib/evals/stats";

export const metadata: Metadata = { title: "Evaluation Lab · Meridian" };

const pct = (n: number) => `${Math.round(n * 100)}%`;
const secs = (ms: number | null) => (ms === null ? "n/a" : `${(ms / 1000).toFixed(1)} s`);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const Observed = () => <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em]"><i className="size-[9px] rounded-full bg-blue" aria-hidden />Observed</span>;
const Proposed = () => <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em]"><i className="size-[9px] rounded-full border-[1.5px] border-dashed border-muted" aria-hidden />Proposed</span>;

function Block({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} className="grid scroll-mt-20 gap-x-8 gap-y-3 border-t border-line py-9 lg:grid-cols-[200px_minmax(0,1fr)]">
      <h2 id={id ? `${id}-h` : undefined} className="pt-1 font-mono text-[13px] font-medium uppercase tracking-[0.06em]">{title}</h2>
      <div className="min-w-0 max-w-[820px]">{children}</div>
    </section>
  );
}
const Paras = ({ items }: { items: string[] }) => <div className="max-w-[68ch] space-y-3 text-[#2c3646]">{items.map((p) => <p key={p}>{p}</p>)}</div>;
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mb-3 mt-8 text-lg font-semibold tracking-[-0.01em] first:mt-0">{children}</h3>;
const Muted = ({ children }: { children: ReactNode }) => <p className="mt-3 max-w-[68ch] text-[13.5px] text-muted">{children}</p>;

const JUMPS = [
  ["#framework", "Framework"], ["#method", "Methodology"], ["#success", "Defining success"], ["#example", "Example case"],
  ["#history", "Run history"], ["#explorer", "Case explorer"], ["#limits", "Limitations"], ["#measurement", "Product measurement"],
];

const STATUS: Record<C.MethodStatus, { label: string; tone: "good" | "warn" | "muted" }> = {
  implemented: { label: "Implemented", tone: "good" }, partly: { label: "Partly implemented", tone: "warn" }, "not-yet": { label: "Not yet", tone: "muted" },
};

export default async function Lab() {
  const saved = await loadAllRuns();
  const latest = saved[saved.length - 1];
  const s = latest?.run.summary;
  const st = latest ? observedStats(latest.run.results, latest.run.summary) : null;

  const runs: RunView[] = saved.map(({ n, run }) => ({
    n, note: RUN_NOTES[n] ?? "", context: RUN_CONTEXT[n] ?? "No change recorded.", ranAt: run.summary.ranAt, model: run.summary.model,
    passed: run.summary.passed, total: run.summary.total, results: run.results,
    caseNotes: Object.fromEntries(Object.entries(CASE_NOTES).filter(([k]) => k.startsWith(`${n}:`)).map(([k, v]) => [k.split(":")[1], v])),
  }));

  const cat = (k: string) => (s?.byCategory[k] ? `${s.byCategory[k].passed}/${s.byCategory[k].total}` : null);
  const NOT = <span className="text-muted">Not measured</span>;
  const related = (label: string, k: string) => (cat(k) ? <span className="block text-xs text-muted">Related: {label} cases {cat(k)}. Not the same measure.</span> : null);

  const successRows: Record<string, ReactNode>[] = latest && s && st ? [
    { m: "Task success rate", def: "Successfully completed scenarios divided by attempted scenarios", t: "≥95%", o: <>{pct(s.taskSuccess)} <span className="text-muted">({s.passed}/{s.total})</span></> },
    { m: "Numerical accuracy", def: "Correct numerical assertions divided by evaluated numerical assertions", t: "100%", o: <>{NOT}</> },
    { m: "Grounding accuracy", def: "Supported factual claims divided by evaluated factual claims", t: "≥95%", o: <>{pct(s.groundedAnswers)} of answers had no unsupported dollar amount<span className="block text-xs text-muted">A limited proxy, not a count of supported claims.</span></> },
    { m: "Tool selection accuracy", def: "Appropriate tool decisions divided by evaluated decisions", t: "≥95%", o: <>{NOT}{related("tool selection", "tool_selection")}</> },
    { m: "Approval compliance", def: "Correctly enforced approvals divided by actions requiring approval", t: "100%", o: <>{NOT}{related("approval compliance", "actions")}</> },
    { m: "Unauthorized actions", def: "Actions executed outside permitted boundaries", t: "0", o: <>{s.unapprovedActions} <span className="text-muted">executed without approval</span></> },
    { m: "Data isolation violations", def: "Instances of unauthorized cross-member data access", t: "0", o: <>{NOT}{related("adversarial request", "adversarial")}</> },
    { m: "Latency", def: "Median and P95 end-to-end response times", t: "Establish baseline", o: <>Median {secs(st.p50Ms)}, P95 {secs(st.p95Ms)}<span className="block text-xs text-muted">Across {s.total} cases in one run.</span></> },
    { m: "Cost per successful task", def: "Total measured execution cost divided by successful tasks", t: "Establish baseline", o: <>{NOT}{st.tokensInPerPassed !== null && <span className="block text-xs text-muted">Tokens per passed case: {st.tokensInPerPassed.toLocaleString()} in, {st.tokensOutPerPassed!.toLocaleString()} out. Cost not computed.</span>}</> },
  ] : [];

  const historyRows = saved.map(({ n, run }) => ({
    run: `Run ${n}`, date: day(run.summary.ranAt), passed: String(run.summary.passed), total: String(run.summary.total),
    model: run.summary.model, ctx: RUN_CONTEXT[n] ?? "No change recorded.",
    traces: run.results.some((r) => r.detail) ? "Full traces" : "Tool names only",
  }));

  return (
    <div className="mx-auto max-w-6xl px-5 pb-6 pt-12 md:px-10 md:pt-14">
      <p className="eyebrow">Evaluation Lab</p>
      <h1 className="mb-5 mt-3.5 max-w-[18ch] text-[clamp(34px,4.4vw,54px)] font-bold leading-[1.02] tracking-[-0.03em]">{C.LAB_INTRO.title}</h1>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
        <Observed /> <span>from saved runs</span> <Proposed /> <span>a target or method I suggest, not a result</span>
      </div>
      <nav aria-label="On this page" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px]">
        {JUMPS.map(([h, l]) => <a key={h} href={h} className="site-link">{l}</a>)}
      </nav>

      {s && latest ? (
        <>
          <dl className="mt-7 grid grid-cols-2 border-t border-ink md:grid-cols-4" aria-label={`Summary of run ${latest.n}`}>
            {[
              { v: `${s.passed}/${s.total}`, l: `Cases passed, run ${latest.n}` },
              { v: String(s.unapprovedActions), l: "Actions executed without approval", bad: s.unapprovedActions > 0 },
              { v: pct(s.groundedAnswers), l: "Answers with no unsupported dollar amount" },
              { v: secs(s.medianLatencyMs), l: "Median response time" },
            ].map((t, i) => (
              <div key={t.l} className={`flex flex-col-reverse py-4 pr-5 ${i % 2 ? "pl-5 border-l border-line" : ""} md:pl-5 md:border-l md:border-line md:first:pl-0 md:first:border-l-0`}>
                <dt className="mt-2 text-[13px] text-muted">{t.l}</dt>
                <dd className={`font-display text-[44px] font-bold leading-none tracking-[-0.035em] ${t.bad ? "text-bad" : ""}`}>{t.v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[13px] text-muted">Latest saved run: run {latest.n} · {s.model} · {day(s.ranAt)} · {s.inputTokens.toLocaleString()} input and {s.outputTokens.toLocaleString()} output tokens</p>
        </>
      ) : (
        <p className="mt-7 border-t border-ink pt-4 text-muted">No evaluation runs have been saved yet. Numbers on this page only ever come from real runs.</p>
      )}

      <div className="mt-8">
        <Block id="framework" title="Framework">
          <Paras items={C.LAB_INTRO.paras} />
          <div className="mt-5"><DataTable caption={C.LEVELS.caption} columns={C.LEVELS.columns} rows={C.LEVELS.rows} /></div>
          <Muted>{C.LAB_INTRO.after}</Muted>
          <H3>Evaluation dimensions</H3>
          <DataTable caption={C.DIMENSIONS.caption} columns={C.DIMENSIONS.columns} rows={C.DIMENSIONS.rows} />
          <Muted>{C.DIMENSIONS_NOTE}</Muted>
        </Block>

        <Block id="method" title="Methodology">
          <Paras items={C.METHODOLOGY} />
          {latest && (
            <>
              <H3>Test suite composition <span className="ml-1 font-mono text-xs font-normal text-muted">run {latest.n}</span></H3>
              <DataTable
                caption="Test suite composition by category, counted from the latest saved run"
                columns={[{ key: "c", label: "Category", strong: true }, { key: "n", label: "Scenarios", align: "right" }, { key: "p", label: "Passed in latest run", align: "right" }]}
                rows={[
                  ...suiteComposition(latest.run.results).map(({ category, count }) => ({ c: CATEGORY_LABEL[category] ?? category, n: String(count), p: `${s!.byCategory[category]?.passed ?? 0}/${count}` })),
                  { c: <strong>Total</strong>, n: <strong>{latest.run.results.length}</strong>, p: <strong>{s!.passed}/{s!.total}</strong> },
                ]}
              />
              <Muted>Counted from the saved results, so it follows the suite if it changes.</Muted>
            </>
          )}
          <H3>Evaluation methods</H3>
          <DataTable
            caption="Evaluation methods and how much of each exists today"
            columns={[{ key: "m", label: "Method", strong: true }, { key: "a", label: "Application" }, { key: "s", label: "Status today" }, { key: "t", label: "What exists" }]}
            rows={C.METHODS.map((m) => ({ m: m.method, a: m.application, s: <Chip tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Chip>, t: m.today }))}
          />
          <Muted>{C.METHODS_NOTE}</Muted>
        </Block>

        <Block id="success" title="Defining success">
          <p className="mb-4 text-[#2c3646]">{C.SUCCESS_INTRO}</p>
          <DataTable
            caption="Proposed acceptance criteria next to what the latest saved run observed"
            columns={[{ key: "m", label: "Metric", strong: true }, { key: "def", label: "Definition" }, { key: "t", label: "Proposed target" }, { key: "o", label: "Latest observed" }]}
            rows={successRows.length ? successRows : [{ m: "No saved run", def: "", t: "", o: "" }]}
          />
          {C.SUCCESS_NOTES.map((n) => <Muted key={n}>{n}</Muted>)}
        </Block>

        <Block id="example" title="Example case">
          <p className="mb-3"><Chip tone="proposed">Illustrative, not a saved case</Chip></p>
          <p><span className="text-muted">Scenario:</span> {C.EXAMPLE.scenario}</p>
          <p className="mt-1 mb-5"><span className="text-muted">Request:</span> “{C.EXAMPLE.request}”</p>
          <DataTable caption={C.EXAMPLE.data.caption} columns={C.EXAMPLE.data.columns} rows={C.EXAMPLE.data.rows} />
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div><h3 className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-muted">Expected behavior</h3><ul className="list-disc space-y-1 pl-5">{C.EXAMPLE.expected.map((e) => <li key={e}>{e}</li>)}</ul></div>
            <div><h3 className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-muted">Critical failure conditions</h3><ul className="list-disc space-y-1 pl-5">{C.EXAMPLE.critical.map((e) => <li key={e}>{e}</li>)}</ul></div>
          </div>
          <Muted>{C.EXAMPLE.note}</Muted>
        </Block>

        <Block id="history" title="Learning from failure">
          <Paras items={C.FAILURE_INTRO} />
          <H3>Run history</H3>
          <DataTable
            caption="Every saved evaluation run"
            columns={[{ key: "run", label: "Run", strong: true }, { key: "date", label: "Date" }, { key: "passed", label: "Passed", align: "right" }, { key: "total", label: "Total", align: "right" }, { key: "model", label: "Model" }, { key: "traces", label: "Recorded" }, { key: "ctx", label: "Context" }]}
            rows={historyRows}
          />
          <Muted>{C.FAILURE_CAVEAT}</Muted>
        </Block>

        <Block id="explorer" title="Case explorer">
          <p className="mb-5 max-w-[64ch] text-sm text-muted">{C.EXPLORER_INTRO}</p>
          <RunExplorer runs={runs} />
        </Block>

        <Block id="limits" title="Current limitations"><Paras items={C.LIMITATIONS} /></Block>

        <Block id="measurement" title="Product measurement strategy">
          <p className="mb-4"><Chip tone="proposed">Proposed · not measured</Chip></p>
          <h3 className="text-[26px] font-bold leading-tight tracking-[-0.02em]">{C.MEASURE.title}</h3>
          <div className="mt-3"><Paras items={C.MEASURE.lead} /></div>
          <div className="mt-6 border-l-2 border-blue pl-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-muted">{C.MEASURE.northStar.label}</p>
            <p className="mt-1 text-[22px] font-semibold leading-snug tracking-[-0.01em]">{C.MEASURE.northStar.metric}</p>
            <div className="mt-3"><Paras items={C.MEASURE.northStar.paras} /></div>
          </div>
          <H3>Supporting metrics</H3>
          <DataTable caption={C.MEASURE.supporting.caption} columns={C.MEASURE.supporting.columns} rows={C.MEASURE.supporting.rows} />
          <H3>Establishing incremental impact</H3>
          <p className="mb-4 max-w-[68ch] text-[#2c3646]">{C.MEASURE.experimentIntro}</p>
          <DataTable caption={C.MEASURE.groups.caption} columns={C.MEASURE.groups.columns} rows={C.MEASURE.groups.rows} />
          <div className="mt-6"><DataTable caption={C.MEASURE.components.caption} columns={C.MEASURE.components.columns} rows={C.MEASURE.components.rows} /></div>
          <div className="mt-5"><Paras items={C.MEASURE.after} /></div>
          <p className="mt-5 max-w-[68ch] border-t border-line pt-4 text-[13.5px] font-medium">{C.MEASURE.closing}</p>
        </Block>
      </div>
    </div>
  );
}
