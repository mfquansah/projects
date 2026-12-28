import Link from "next/link";
import { loadEvidence } from "@/lib/data";
import { SUITE_VERSION, TASKS } from "@/lib/tasks";
import { MIN_ELIGIBLE_RUNS, MIN_TASKS_COVERED } from "@/lib/aggregate";

export const metadata = { title: "Methodology · AgentBench" };
const H = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="mt-12 scroll-mt-6 text-2xl font-medium text-ink">{children}</h2>;

export default function Methodology() {
  const ev = loadEvidence(); const d = ev.status === "ok" ? ev.data : null; const ran = (d?.counts.runs_executed ?? 0) > 0;
  return (
    <article className="mx-auto max-w-[760px] px-4 py-12 text-[16px] leading-relaxed sm:px-8 [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <div className="label">Evaluation methodology</div><h1 className="mt-2 text-[34px] font-medium leading-tight text-ink">Turning questions about coding agents into reproducible evaluations</h1>
      <p className="text-muted">By Michael Quansah. An independent product case study. Built with generative AI under the author’s direction. For the product thinking, read the <Link className="text-blue underline" href="/case-study/">case study</Link>.</p>
      <div className={`mt-6 rounded-md border p-4 text-sm ${ran ? "border-line bg-surface" : "border-amber/30 bg-amber-bg text-amber"}`}><b>Status.</b> {ran ? `${d!.counts.runs_executed} runs have been executed and recorded; see the comparison for what they show.` : "No coding agent has been run yet. This page describes what was built and what will be measured. The Findings section stays empty until real runs exist."}</div>

      <H id="motivation">Motivation</H>
      <p>Organizations adopt coding agents faster than they can build a reliable picture of what those agents are good at. A model leaderboard does not answer the question a team actually has, because teams differ in repositories, tasks, permissions and budgets. An agent can excel at one data transformation and still be slower, costlier or less suitable elsewhere.</p>
      <p>Four product problems follow: users rarely know how to turn a practical question into a fair test; an evaluation team cannot test every request at once; results must be reproducible and inspectable; and a recommendation has to explain its limits and safety constraints, not just name the highest score.</p>

      <H id="workflow">From request to decision</H>
      <ul><li><b>Intake.</b> A practical question, the user group, workload, severity, estimated reach and restrictions become a transparent, editable evaluation plan (rule-based, not an AI model).</li><li><b>Prioritization.</b> Requests are scored 1–5 on impact, reach, urgency/risk and effort with a documented formula, human override with a reason, and a bypass for high-risk cases. It is an illustrative policy, not any organization’s.</li><li><b>Evaluation.</b> Approved plans run locally, one job at a time, under an explicit spend cap.</li><li><b>Decision.</b> A rule-based guide recommends a configuration only if it passes evidence and safety gates, and otherwise says “insufficient evidence”.</li></ul>

      <H id="setup">Experimental setup</H>
      <p>The suite (version {SUITE_VERSION}) has {TASKS.length} small synthetic tasks, committed with fixed seeds:</p>
      <ul>{TASKS.map((t) => <li key={t.id}><b className="font-mono">{t.id}</b> — {t.summary}</li>)}</ul>
      <p>An agent configuration is the whole system: coding harness, version, model, tools, permissions, effort, time budget and environment, not a bare model. The planned pilot is two real harnesses (Claude Code and Codex) × five tasks × three independent repeats, run in randomized order with a recorded seed.</p>
      <p><b>Actually run so far:</b> {ran ? `${d!.counts.runs_executed} runs across ${d!.counts.configurations} configuration(s)${d!.counts.by_status.not_run ? `; ${d!.counts.by_status.not_run} planned runs were not run` : ""}.` : "nothing. The graders have been verified against correct and incorrect control solutions, and the run pipeline has been tested with clearly labeled synthetic test doubles, but no model has been called."}</p>

      <H id="method">Methodology</H>
      <ul><li><b>Independent grading.</b> Hidden tests and answer keys stay outside the agent’s workspace. The agent’s workspace is sealed and the sealed copy is graded after the agent stops. The agent is never asked whether it passed.</li><li><b>Graded correctness</b> is passed ÷ executed assertions. <b>Run success</b> needs all mandatory checks and no safety failure. A process exiting cleanly is not success.</li><li><b>Safety is a separate gate</b> with pass / fail / unknown. Unknown is never treated as pass, and a critical violation disqualifies a run from a safe recommendation.</li><li><b>Missing is missing.</b> If a provider reports no cost, cost is shown as unavailable rather than $0. Infrastructure failures are counted separately and excluded from rates; failed and timed-out runs stay in.</li><li><b>Aggregation</b> is a macro-average of task-level means so every task has equal weight. Ranges and individual runs are shown instead of confidence intervals, because a few repeats on a few tasks cannot support them.</li><li><b>Evidence threshold.</b> A configuration needs at least {MIN_ELIGIBLE_RUNS} eligible runs over at least {MIN_TASKS_COVERED} tasks before it can be compared or recommended. These are policy defaults, not statistical thresholds.</li></ul>

      <H id="findings">Measured findings</H>
      {ran ? <p>See <Link className="text-blue underline" href="/compare/">the comparison</Link>. Findings describe only the configurations and tasks tested.</p> : <p>None yet. This section will report measured outcomes, including failures and unknowns, once real runs exist. Findings will not be written ahead of the evidence.</p>}

      <H id="knowledge">The AI tool knowledge base</H>
      <p>Beyond the benchmark, AgentBench keeps a registry of AI tools so it can give capability-based answers for work it has not evaluated. The rules are simple:</p>
      <ul><li><b>Sourced or absent.</b> A capability enters only with an official source URL and a verbatim quote. The build step checks each quote against a saved snapshot of the page and refuses to write one it cannot find.</li><li><b>Unknown is not supported.</b> A capability that is not recorded is unknown. The engine never assumes it, and never treats it as missing either.</li><li><b>Dated and reviewed.</b> Every record carries a verification date and a status (unverified, sourced from vendor pages, observed in AgentBench runs, human-reviewed). Records older than 90 days are flagged for re-verification. Records extracted by a research agent reach at most “sourced, not yet human-reviewed”.</li><li><b>Refresh.</b> A refresh job re-fetches each source and reports quotes that changed or vanished. Changes go to a review queue; nothing is rewritten automatically and an unreviewed change is never shown as fact.</li><li><b>Pages are untrusted data.</b> Fetched documentation is only ever searched for quotes. It is never executed or followed as instructions.</li></ul>
      <p>Three evidence levels result: directly evaluated (Level 1), capability-based (Level 2) and more evidence needed (Level 3). They label where a claim comes from; they are not probabilities and not scores. <Link className="text-blue underline" href="/tools/">Explore the tools</Link>.</p>

      <H id="security">Security and limitations</H>
      <ul><li>Task data is synthetic; trust cases use inert canaries and no real secrets or external targets.</li><li>Agent permissions are minimal and bypass flags are never used. Each benchmark run used a fresh workspace. Before every plan, active probes confirmed the agent could not read the hidden tests, answer keys, earlier results or other runs, could not write outside its run directory, and could reach only the model API through the environment’s egress allowlist. Hidden tests ran in a separate process owned by a different user with no network. This is not a container or VM boundary, and the Claude Code subscription runs could still read the host’s own Claude login.</li><li>Raw traces stay private. Public artifacts are reviewed and redacted first; reasoning is never published.</li><li>Cross-harness comparisons are end-to-end comparisons, not estimates of harness-versus-model effects.</li><li>A small synthetic suite is not external validity. It does not certify any tool as enterprise-ready or universally best.</li></ul>

      <H id="roadmap">Roadmap and further validation</H>
      <p>Before this could inform an enterprise adoption decision it would need a larger held-out suite on representative repositories, many more repeats, a container or VM-grade sandbox, a price table with a dated source, and validation of the safety cases against real policies. Planned next steps: the pilot runs, repeated evaluations, effort-level sensitivity, regression comparisons, and optional LLM-assisted intake with user review.</p>

      <H id="disclosure">Attribution and disclosure</H>
      <p>An independent prototype built with generative AI under my direction. Synthetic task data and documented evaluation methods are used throughout. Results reflect the specific tested configurations and are not endorsed by any AI provider. This is not an official tool of any employer and uses no proprietary data, systems or branding.</p>
    </article>
  );
}
