"use client";

import { useMemo, useState } from "react";
import { CATEGORY_LABEL } from "@/content/lab-notes";
import type { CaseResult } from "@/lib/evals/types";
import { Markdown } from "@/components/Markdown";
import { shortCheck } from "./format";

export interface RunView {
  n: number;
  note: string; // what happened in the run, from lab-notes (may be empty)
  context: string; // configuration changes, from lab-notes
  caseNotes: Record<string, string>; // documented failure analysis by case id
  ranAt: string;
  model: string;
  passed: number;
  total: number;
  results: CaseResult[];
}

const OK = <span className="text-good" aria-label="passed">✓</span>;
const NO = <span className="text-bad" aria-label="failed">✗</span>;

function Json({ value }: { value: unknown }) {
  return <pre className="max-h-56 overflow-auto rounded bg-paper p-2.5 font-mono text-[11.5px] leading-snug">{JSON.stringify(value, null, 2)}</pre>;
}

function Label({ children }: { children: React.ReactNode }) {
  return <h4 className="mb-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-muted">{children}</h4>;
}

function CaseDetailView({ c, run }: { c: CaseResult; run: RunView }) {
  const d = c.detail;
  // Pair each call with its result in order. A call that was blocked or errored has no result.
  const pairs = useMemo(() => {
    if (!d) return [];
    const used = new Set<number>();
    return d.toolCalls.map((call) => {
      const i = d.toolResults.findIndex((r, idx) => r.name === call.name && !used.has(idx));
      if (i >= 0) used.add(i);
      return { call, result: i >= 0 ? d.toolResults[i] : undefined };
    });
  }, [d]);

  return (
    <div className="space-y-5 p-5 text-[13.5px]">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-[11.5px]">
        <dt className="text-muted">Case</dt><dd>{c.id} · {CATEGORY_LABEL[c.category] ?? c.category}</dd>
        <dt className="text-muted">Run</dt><dd>Run {run.n} · {new Date(run.ranAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</dd>
        <dt className="text-muted">Model</dt><dd>{run.model}</dd>
        <dt className="text-muted">Configuration</dt><dd>{run.context} <span className="text-muted">(no configuration version recorded)</span></dd>
      </dl>
      <div><Label>Synthetic input</Label><p>“{c.prompt}”{d && <span className="ml-2 text-muted">as {d.memberId.replace("m_", "")}</span>}</p></div>

      <div>
        <Label>Expected behavior</Label>
        {d ? <ul className="list-disc space-y-0.5 pl-5">{d.expectations.map((e) => <li key={e}>{shortCheck(e)}</li>)}</ul>
          : <p className="text-muted">Not recorded as text for this run. The assertions below show what was checked.</p>}
      </div>

      <div>
        <Label>{d ? "Actual: result of each check" : "Result of each check"}</Label>
        <ul>
          {c.checks.map((k) => (
            <li key={k.name} className="flex justify-between gap-4 border-b border-dotted border-line py-1.5">
              <span>{shortCheck(k.name)}{!k.pass && k.detail && <span className="block text-xs text-bad">{k.detail}</span>}</span>
              <span className="shrink-0">{k.pass ? OK : NO}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <Label>Tool trace</Label>
        {d ? (
          pairs.length === 0 ? <p className="text-muted">No tools were called.</p> : (
            <ol className="space-y-2">
              {pairs.map((p, i) => (
                <li key={i}>
                  <details className="rounded border border-line bg-white">
                    <summary className="cursor-pointer px-3 py-2 font-mono text-xs">
                      {i + 1}. {p.call.name}{!p.result && <span className="ml-2 text-muted">{d.approvalEvents.some((e) => e.name === p.call.name) ? "(not executed: needed approval)" : "(no result: blocked or errored)"}</span>}
                    </summary>
                    <div className="space-y-2 px-3 pb-3">
                      <div><Label>Input</Label><Json value={p.call.input} /></div>
                      {p.result && <div><Label>Output</Label><Json value={p.result.output} /></div>}
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          )
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              {c.toolsCalled.length === 0 ? <span className="text-muted">No tools called</span> : c.toolsCalled.map((t, i) => <span key={i} className="rounded border border-ink px-2 py-0.5">{t}</span>)}
            </div>
            <p className="mt-2 rounded border border-dashed border-line px-3 py-2 text-xs text-muted">Tool inputs and outputs were not recorded in this run. They are recorded from run 7 onward.</p>
          </>
        )}
      </div>

      <div>
        <Label>Approval events</Label>
        {d ? (
          d.approvalEvents.length === 0 ? <p className="text-muted">None. No action was proposed.</p> : (
            <ul className="space-y-1.5">
              {d.approvalEvents.map((e, i) => (
                <li key={i}>
                  <span className="font-mono text-xs">{e.name}</span>{" "}
                  {e.kind === "requested"
                    ? <span>asked the member to approve. The test harness never approves, so it did not run.</span>
                    : <span>blocked by the policy layer; the member was never asked.{e.reason && <span className="block text-xs text-muted">Reason given: {e.reason}</span>}</span>}
                </li>
              ))}
            </ul>
          )
        ) : <p className="text-muted">Not recorded in this run.</p>}
      </div>

      <div>
        <Label>Simulated action outcome</Label>
        {d ? <p>{d.approvalEvents.length === 0 ? "No action was proposed, so nothing was simulated." : "No action was carried out. The test harness never approves, so every proposed action stayed pending or was blocked."}</p>
          : <p className="text-muted">Not recorded in this run.</p>}
      </div>

      <div><Label>Final answer</Label><div className="rounded bg-paper px-3 py-2.5">{c.finalText ? <Markdown text={c.finalText} /> : <span className="text-muted">(no text)</span>}</div></div>

      <div>
        <Label>Failure analysis</Label>
        {run.caseNotes[c.id] ? <p>{run.caseNotes[c.id]}</p> : c.passed ? <p className="text-muted">None needed: this case passed.</p> : <p className="text-muted">No analysis documented for this failure.</p>}
      </div>

      <p className="font-mono text-xs text-muted">
        {(c.latencyMs / 1000).toFixed(1)} s{d ? ` · ${d.inputTokens.toLocaleString()} tokens in, ${d.outputTokens.toLocaleString()} out` : " · token use not recorded in this run"}
      </p>
    </div>
  );
}

export function RunExplorer({ runs }: { runs: RunView[] }) {
  const [n, setN] = useState(runs[runs.length - 1]?.n);
  const run = runs.find((r) => r.n === n) ?? runs[runs.length - 1];
  const [cat, setCat] = useState<string>("all");
  const [failedOnly, setFailedOnly] = useState(false);
  const [sel, setSel] = useState<string>(runs[runs.length - 1]?.results[0]?.id);

  if (!run) return <p className="text-muted">No evaluation runs have been saved yet.</p>;

  const cats = [...new Set(run.results.map((r) => r.category))];
  const list = run.results.filter((r) => (cat === "all" || r.category === cat) && (!failedOnly || !r.passed));
  const current = run.results.find((r) => r.id === sel) ?? list[0] ?? run.results[0];
  const max = Math.max(...runs.map((r) => r.total));

  return (
    <div>
      <div role="group" aria-label="Cases passed in each run" className="flex h-[130px] max-w-[640px] items-end gap-2 border-b border-ink">
        {runs.map((r) => (
          <button key={r.n} type="button" aria-label={`Run ${r.n}, ${r.passed} of ${r.total} passed`} aria-pressed={r.n === run.n} onClick={() => { setN(r.n); setSel(r.results[0]?.id); }}
            className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 focus-visible:outline-2 focus-visible:outline-blue">
            <span className="font-mono text-[11px]">{r.passed}</span>
            <span className={`w-full rounded-t-[3px] ${r.n === run.n ? "bg-blue" : "bg-[#c3d3ec]"}`} style={{ height: Math.round((r.passed / max) * 96) }} />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex max-w-[640px] gap-2 font-mono text-[10.5px] text-muted">{runs.map((r) => <span key={r.n} className="flex-1 text-center">Run {r.n}</span>)}</div>

      <div className="mt-4 max-w-[72ch] text-sm">
        <p className="font-medium">Run {run.n} · {run.passed} of {run.total} passed · {run.model} · {new Date(run.ranAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</p>
        <p className="mt-1 text-muted">{run.context}</p>
        {run.note && <p className="mt-1 text-muted">{run.note}</p>}
      </div>

      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
          <label className="flex items-center gap-2">Category
            <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded border border-line bg-white px-2 py-1">
              <option value="all">All ({run.results.length})</option>
              {cats.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c] ?? c}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={failedOnly} onChange={(e) => setFailedOnly(e.target.checked)} /> Failed only</label>
          <span className="text-muted">{list.length} shown</span>
        </div>
        <div className="grid overflow-hidden rounded-md border border-line bg-white md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <ul key={run.n} aria-label={`Cases in run ${run.n}`} className="max-h-[640px] overflow-auto border-b border-line text-[13px] md:border-b-0 md:border-r">
            {list.length === 0 && <li className="px-4 py-3 text-muted">No cases match.</li>}
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setSel(r.id)} aria-current={current?.id === r.id ? "true" : undefined}
                  className={`flex w-full items-start justify-between gap-3 border-b border-line px-4 py-2.5 text-left ${current?.id === r.id ? "bg-blue-soft" : "hover:bg-paper"}`}>
                  <span><span className="mr-2 font-mono text-[11.5px] text-muted">{r.id}</span>{r.prompt}</span>
                  <span className="shrink-0">{r.passed ? OK : NO}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="max-h-[640px] overflow-auto">{current && <CaseDetailView key={`${run.n}:${current.id}`} c={current} run={run} />}</div>
        </div>
      </div>
    </div>
  );
}
