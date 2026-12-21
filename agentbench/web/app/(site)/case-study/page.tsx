import Link from "next/link";
import { loadEvidence } from "@/lib/data";
import { primaryBtn, linkBtn } from "@/components/ui";
import { day } from "@/lib/format";

export const metadata = { title: "Product Case Study · AgentBench" };
const H = ({ id, children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="mt-14 scroll-mt-6 text-2xl font-medium text-ink">{children}</h2>;
const Decision = ({ n, title, children, measure, tradeoff }: { n: number; title: string; children: React.ReactNode; measure: string; tradeoff: string }) => (
  <section className="mt-12 border-t border-line pt-6"><div className="label">Product decision {n}</div><h3 className="mt-1 text-xl font-medium text-ink">{title}</h3>{children}
    <p><b>How I’d measure this:</b> {measure}</p><p><b>Trade-off:</b> {tradeoff}</p></section>);

export default function CaseStudy() {
  const ev = loadEvidence(); const d = ev.status === "ok" ? ev.data : null; const ran = (d?.counts.runs_executed ?? 0) > 0;
  const tasks = d ? [...new Set(d.runs.map((r) => r.task_id))].sort() : [];
  return (
    <article className="mx-auto max-w-[760px] px-4 py-12 text-[16px] leading-relaxed sm:px-8 [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <div className="label">Product Case Study</div>
      <h1 className="mt-2 text-[34px] font-medium leading-tight text-ink">From AI benchmarks to better product decisions</h1>
      <p className="text-muted">By Michael Quansah. An independent product case study.</p>
      <p>With the growing number of AI tools available, I’ve been thinking about how people can make more informed decisions about when to use one tool over another. General-purpose model rankings can be useful, but they rarely answer the questions that come up in everyday work: will this tool produce the right output, can I trust it for this task, and is the additional time or cost worthwhile?</p>
      <p>AgentBench is my exploration of how those questions could become a product. I chose coding agents as the initial use case because their outputs can often be independently tested. The wider idea is to build a reusable decision-support experience for evaluating AI tools across different kinds of work.</p>

      <H id="problem">The decision is more specific than the technology</H>
      <p>A developer fixing a bug, an analyst writing a SQL query and an AI enablement team standardizing tools may have different definitions of success. A useful evaluation must start with those requirements.</p>
      <p>For an individual, the experience should reduce the work of comparing tools. For an organization, it should also help translate requests into tests, prioritize evaluation capacity and share recommendations with the appropriate safeguards.</p>
      <p>These are initial customer hypotheses. Interviews and observation would help establish which decisions are most frequent, which are highest impact and where existing workflows fall short.</p>

      <H id="strategy">Start narrow. Build for reuse.</H>
      <p>I chose three priorities for the first product:</p>
      <ul><li>Make it easy to find relevant comparisons and understand how success was defined.</li><li>Base the comparison on real execution and independent tests.</li><li>Translate results into a decision, with appropriate caveats and a recommended next step.</li></ul>
      <p>The underlying workflow should make it possible to add new categories without pretending that coding, research and document analysis can be graded in the same way.</p>
      <ol className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4" aria-label="Roadmap (direction, not current functionality)">
        {[["Now", "Coding agents"], ["Next", "Task-specific evaluation workflows"], ["Later", "Additional AI domains"], ["Later", "Shared organizational decision support"]].map(([k, v], i) => (
          <li key={v} className="rounded-md border border-line bg-surface p-3 text-sm"><span className="font-mono text-xs text-muted">{k}</span><div className="mt-1 font-medium text-ink">{v}</div>{i > 0 ? <div className="mt-1 text-xs text-muted">Direction, not current functionality</div> : <div className="mt-1 text-xs text-muted">Built; awaiting real runs</div>}</li>))}</ol>

      <Decision n={1} title="Compare configurations, not just model names." measure="Repeatability across independent attempts; availability and completeness of configuration metadata; results segmented by task and version." tradeoff="End-to-end comparisons are useful to customers, but they cannot by themselves establish whether a particular model or harness caused an observed difference.">
        <p>The effectiveness of a coding agent depends on more than the underlying model. Its harness, tools, permissions, effort settings and environment affect what it can accomplish.</p>
        <p>The evaluation design treats each tested combination as a configuration. Comparisons should hold task requirements constant and disclose differences that cannot be controlled.</p></Decision>
      <Decision n={2} title="Make quality verifiable." measure="Mandatory task checks, independently graded correctness, reliable completion, grader control tests and safety outcomes." tradeoff="Deterministic tests are reproducible but cannot capture every subjective quality issue or production risk. New domains require different approaches.">
        <p>For coding and analytical tasks, I would rather evaluate the output against an independently defined set of checks than ask a model to grade itself.</p>
        <p>AgentBench’s design uses controlled task fixtures, independent tests, expected outputs and inspectable artifacts. Safety is evaluated separately rather than averaged into a general quality score. Real results are published only when verified.</p></Decision>
      <Decision n={3} title="Make the recommendation conditional." measure="Whether recommendations meet declared constraints, whether users can understand and verify a recommendation, and whether they make successful decisions on relevant subsequent tasks." tradeoff="Small or incomplete samples may support only a weak recommendation. In that case, the product should say there is insufficient evidence and propose the next evaluation.">
        <p>The cheapest or fastest tool may not meet the quality threshold. A high-scoring configuration may be unsuitable if its safety status is unknown.</p>
        <p>The decision guide lets users define what matters, filter by hard constraints and compare eligible options. It shows the supporting runs and the limitations of that recommendation. <Link className="text-blue underline" href="/decision/">Try the decision guide.</Link></p></Decision>
      <Decision n={4} title="Make evaluation a workflow, not a one-off experiment." measure="Request-to-plan time, time to reviewed recommendation, backlog age, reuse of evidence and whether outdated recommendations are identified." tradeoff="A numerical priority score helps structure decisions, but stakeholder judgment and a documented override remain important.">
        <p>A team may have more requests than evaluation capacity. A useful product should help turn an ambiguous question into a testable plan, then prioritize work based on impact, reach, urgency, effort and risk. High-risk questions may require separate review rather than simply joining a ranked queue.</p>
        <p>This would allow evaluation findings to become reusable organizational knowledge, with dates, configuration versions and reasons for revisiting a decision. <Link className="text-blue underline" href="/requests/">Draft a plan</Link> · <Link className="text-blue underline" href="/backlog/">See the backlog</Link></p></Decision>

      <H id="in-action">From question to decision</H>
      <ol className="mt-4 list-decimal space-y-3 pl-6">
        <li><b>The question.</b> Which coding agent should I use for an analytical task under a given set of constraints? <Link className="text-blue underline" href="/requests/">Open the request intake</Link>.</li>
        <li><b>The evaluation.</b> Define the input, expected artifact, success checks, tool configurations and budget. The intake drafts this plan with a rule-based generator that runs in your browser.</li>
        <li><b>The evidence.</b> Compare independently graded results and open a real run’s tests and artifacts. <Link className="text-blue underline" href="/lab/">Open the Evaluation Lab</Link>.</li>
        <li><b>The decision.</b> Explain the trade-offs, the selected configuration or an insufficient-evidence outcome, and the next question to test. <Link className="text-blue underline" href="/decision/">Open the decision guide</Link>.</li></ol>
      <p className="text-sm text-muted">{ran ? "These screens show the recorded runs." : "No approved run set exists yet, so steps 3 and 4 show their empty and insufficient-evidence states. I have not substituted example results."}</p>

      <H id="evidence">Evidence, not a leaderboard</H>
      <ul>
        <li><b>Scope:</b> {ran ? `${d!.counts.runs_executed} executed runs across ${d!.counts.configurations} configuration(s) and task(s) ${tasks.join(", ")}; suite ${d!.suite_versions.join(", ")}; last run ${d!.last_run_at ? day(d!.last_run_at) : "unknown"}.` : "no executed runs yet."}</li>
        <li><b>Method:</b> controlled fixtures, hidden-test grading outside the agent’s workspace, repeated runs where actually performed, and documented constraints. {ran ? "" : "This is the planned method; it has not been executed against a real agent."}</li>
        <li><b>Finding:</b> {ran ? <>see <Link className="text-blue underline" href="/workbench/">the comparison</Link> for observed results, including failures and unknowns.</> : "Evaluation findings will be published after the controlled runs and independent grading are complete."}</li>
        <li><b>Decision implication:</b> results would guide a scoped choice for the tested tasks or motivate additional testing. They are not a general ranking.</li>
        <li><b>Limitations:</b> task representativeness, small sample sizes, configuration effects, missing usage and cost fields, and bounded safety coverage. Runs currently execute in a plain subprocess rather than a network-isolated container.</li></ul>
      <p><Link className="text-blue underline" href="/methodology/">View evaluation methodology</Link> · <Link className="text-blue underline" href="/lab/">run evidence</Link></p>

      <H id="success">An accurate benchmark is only useful if it helps someone make a better decision</H>
      <p>Separate benchmark performance from the impact of the product. Correctness, latency, cost and safety measure evaluated configurations. They do not establish that AgentBench has improved adoption, productivity or spending.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-left text-[15px]"><caption className="sr-only">Proposed product outcome measures</caption><thead><tr className="border-b border-line"><th scope="col" className="py-2 pr-4">Product outcome</th><th scope="col" className="py-2">Proposed measure</th></tr></thead><tbody className="align-top">{[
        ["People can identify a suitable tool faster", "Median elapsed time from a task-selection or intake start to a decision accepted by the user"],
        ["People make better-supported decisions", "Share of completed decisions with relevant evidence and explicit constraints; independent review on held-out tasks"],
        ["Chosen tools perform well in practice", "Task completion and quality on subsequent representative work; repeat attempts and rework"],
        ["Evidence remains useful", "Repeat usage, reuse of prior evaluations, recommendation refresh time and coverage of frequent request types"],
        ["Responsible adoption", "Observed policy violations, unsafe recommendations, inappropriate overrides, missing provenance and user-reported incidents"]].map(([a, b]) => <tr key={a} className="border-b border-line"><th scope="row" className="py-2 pr-4 font-medium text-ink">{a}</th><td className="py-2">{b}</td></tr>)}</tbody></table></div>
      <p><b>North-star hypothesis:</b> the share of eligible AI-tool decisions that lead to a successful subsequent task outcome, meeting declared quality and policy constraints. Track both coverage and missing follow-up outcomes; do not optimize a selectively reported numerator. For the initial product, time to evidence-backed decision and recommendation acceptance are more feasible leading indicators.</p>
      <p className="text-sm text-muted">All of the above are proposed measures. No adoption or user outcomes have been observed.</p>

      <H id="validate">How I would validate this</H>
      <ol className="mt-3 list-decimal space-y-2 pl-6">
        <li><b>Discovery.</b> Interview individual builders, engineers, analysts and AI enablement teams. Observe a recent tool-selection decision, identify alternatives and capture what uncertainty actually cost them.</li>
        <li><b>Usability.</b> Give participants a representative task and ask them to use the current experience to decide which tool to try. Observe comprehension, feasibility, confidence and ability to locate the evidence.</li>
        <li><b>Decision-quality pilot.</b> Compare the workflow against participants’ current approach on matched tasks. Use independent outcome checks and capture time, effort and rework. Where practical, randomize order or assignment and avoid comparing different task mixes.</li>
        <li><b>Enterprise pilot.</b> Start with a bounded team and approved tools. Track real outcomes, policy requirements, request coverage, operational cost and feedback. Review results before expanding.</li>
        <li><b>Iteration.</b> Prioritize gaps found in decisions and subsequent work rather than adding arbitrary benchmark categories.</li></ol>
      <p>Meaningful improvements, guardrails, sample size and scope would be predefined before a controlled test. Experiments with real users are future work; none have been run.</p>

      <H id="next">Build an evaluation foundation people can return to</H>
      <p>Once the coding use case has demonstrated value, the next step is to learn which other categories of work would benefit from the same experience. The challenge is not simply adding more tools. It is creating trustworthy ways to evaluate different outcomes and keeping recommendations relevant as AI capabilities evolve.</p>
      <p>For teams, I’d also explore reusable evaluation requests, versioned recommendations, regression alerts and integration with the way they choose and govern AI tools today.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/workbench/" className={primaryBtn}>Explore AgentBench</Link><Link href="/about/" className={linkBtn}>About Me</Link></div>
    </article>
  );
}
