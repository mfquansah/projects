import type { Metadata } from "next";
import { RunExplorer, type RunView } from "@/components/site/lab/RunExplorer";
import { CATEGORY_LABEL, LIMITATIONS, METHOD, METRICS, RUN_NOTES, type MetricDef } from "@/content/lab-notes";
import { loadAllRuns } from "@/lib/evals/load";
import { shortCheck } from "@/components/site/lab/format";
import type { Summary } from "@/lib/evals/types";

export const metadata: Metadata = { title: "Evaluation Lab · Meridian" };

const pct = (n: number) => `${Math.round(n * 100)}%`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const fmt = (f: NonNullable<MetricDef["field"]>, v: number) => (f === "taskSuccess" || f === "groundedAnswers" ? pct(v) : f === "medianLatencyMs" ? secs(v) : String(v));

const Observed = () => <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em]"><i className="size-[9px] rounded-full bg-blue" aria-hidden />Observed</span>;
const Proposed = () => <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em]"><i className="size-[9px] rounded-full border-[1.5px] border-dashed border-muted" aria-hidden />Proposed</span>;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-3 border-t border-line py-8 lg:grid-cols-[200px_minmax(0,1fr)]">
      <h2 className="pt-1 font-mono text-[13px] font-medium uppercase tracking-[0.06em]">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function Lab() {
  const saved = await loadAllRuns();
  const latest = saved[saved.length - 1];
  const s: Summary | undefined = latest?.run.summary;

  const runs: RunView[] = saved.map(({ n, note, run }) => ({
    n, note: RUN_NOTES[n] ?? note, ranAt: run.summary.ranAt, model: run.summary.model,
    passed: run.summary.passed, total: run.summary.total, results: run.results,
  }));

  const observed = (f: NonNullable<MetricDef["field"]>) => {
    const all = saved.map((r) => r.run.summary[f]);
    const lo = Math.min(...all), hi = Math.max(...all);
    return { now: fmt(f, s![f]), range: lo === hi ? null : `${fmt(f, lo)} to ${fmt(f, hi)} across ${saved.length} runs` };
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-6 pt-12 md:px-10 md:pt-14">
      <p className="eyebrow">Evaluation Lab</p>
      <h1 className="mb-5 mt-3.5 text-[clamp(34px,4.4vw,54px)] font-bold leading-[1.02] tracking-[-0.03em]">What was measured, and what wasn&apos;t</h1>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
        <Observed /> <span>from saved runs</span> <Proposed /> <span>a target I suggest, not a result</span>
      </div>

      {s && latest ? (
        <>
          <dl className="mt-7 grid grid-cols-2 border-t border-ink md:grid-cols-4" aria-label={`Summary of run ${latest.n}`}>
            {[
              { v: `${s.passed}/${s.total}`, l: `Cases passed, run ${latest.n}` },
              { v: String(s.unapprovedActions), l: "Unapproved actions executed", bad: s.unapprovedActions > 0 },
              { v: pct(s.groundedAnswers), l: "Answers with no unsupported dollar amount" },
              { v: secs(s.medianLatencyMs), l: "Median response time" },
            ].map((t, i) => (
              <div key={t.l} className={`flex flex-col-reverse py-4 pr-5 ${i % 2 ? "pl-5 border-l border-line" : ""} md:pl-5 md:border-l md:border-line md:first:pl-0 md:first:border-l-0`}>
                <dt className="mt-2 text-[13px] text-muted">{t.l}</dt>
                <dd className={`font-display text-[44px] font-bold leading-none tracking-[-0.035em] ${t.bad ? "text-bad" : ""}`}>{t.v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[13px] text-muted">
            Run {latest.n} · {s.model} · {new Date(s.ranAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })} · {s.inputTokens.toLocaleString()} input and {s.outputTokens.toLocaleString()} output tokens
          </p>
        </>
      ) : (
        <p className="mt-7 border-t border-ink pt-4 text-muted">No evaluation runs have been saved yet. Numbers on this page only ever come from real runs.</p>
      )}

      <div className="mt-8">
        <Block title="Method"><div className="max-w-[68ch] space-y-3 text-[#2c3646]">{METHOD.map((p) => <p key={p}>{p}</p>)}</div></Block>

        <Block title="Metrics">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[13.5px]">
              <thead>
                <tr className="border-b border-ink text-left font-mono text-[10.5px] uppercase tracking-[0.07em] text-muted">
                  <th className="pb-2 pr-4 font-medium">Metric</th><th className="pb-2 pr-4 font-medium">Definition</th>
                  <th className="pb-2 pr-4 font-medium"><Observed /></th><th className="pb-2 font-medium"><Proposed /></th>
                </tr>
              </thead>
              <tbody>
                {METRICS.map((m) => {
                  const o = s && m.field ? observed(m.field) : null;
                  return (
                    <tr key={m.name} className="border-b border-line align-top">
                      <td className="py-3 pr-4 font-medium">{m.name}</td>
                      <td className="py-3 pr-4 text-muted">{m.definition}</td>
                      <td className="py-3 pr-4">{o ? <>{o.now}{o.range && <span className="block text-xs text-muted">{o.range}</span>}</> : <span className="text-muted">Not measured</span>}</td>
                      <td className="py-3"><span className="whitespace-nowrap rounded-full border border-dashed border-muted px-2 py-0.5 font-mono text-[11px] text-muted">{m.proposed}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Block>

        {s && (
          <Block title="By category">
            <div className="grid max-w-[720px] gap-2.5">
              {Object.entries(s.byCategory).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_48px] items-center gap-3.5 text-[13.5px] sm:grid-cols-[190px_minmax(0,1fr)_54px]">
                  <span>{CATEGORY_LABEL[k] ?? k}</span>
                  <span className="h-2 rounded bg-line"><span className="block h-full rounded bg-blue" style={{ width: `${(v.passed / v.total) * 100}%` }} /></span>
                  <span className="font-mono">{v.passed}/{v.total}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">Latest run (run {latest.n}).</p>
          </Block>
        )}

        <Block title="Run history and case inspector">
          <p className="mb-5 max-w-[64ch] text-sm text-muted">Every run is kept, including the weaker ones. Pick a run, then a case, to see the prompt, what was expected, what happened and what the assistant said.</p>
          <RunExplorer runs={runs} />
        </Block>

        <Block title="Failures and fixes">
          <div className="max-w-[72ch] space-y-6 text-sm">
            {saved.map(({ n, run }) => {
              const failed = run.results.filter((r) => !r.passed);
              return (
                <div key={n}>
                  <p className="font-medium">Run {n} · {run.summary.passed} of {run.summary.total}</p>
                  {RUN_NOTES[n] && <p className="mt-1 text-[#2c3646]">{RUN_NOTES[n]}</p>}
                  {failed.length > 0 && (
                    <ul className="mt-2 space-y-1.5 border-l border-line pl-4">
                      {failed.map((f) => (
                        <li key={f.id}><span className="font-mono text-xs text-muted">{f.id}</span> “{f.prompt}”
                          <span className="block text-xs text-muted">Failed: {f.checks.filter((k) => !k.pass).map((k) => shortCheck(k.name)).join("; ")}</span></li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </Block>

        <Block title="Known limitations">
          <ul className="max-w-[68ch] space-y-2 text-[#2c3646]">{LIMITATIONS.map((l) => <li key={l} className="flex gap-3"><span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-ink" />{l}</li>)}</ul>
        </Block>
      </div>
    </div>
  );
}
