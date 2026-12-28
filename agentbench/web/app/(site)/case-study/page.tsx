import Link from "next/link";
import { FrameworkVisual } from "@/components/Framework";
import { loadEvidence } from "@/lib/data";
import { primaryBtn, linkBtn } from "@/components/ui";
import { day } from "@/lib/format";
import { findings } from "@/lib/findings";

export const metadata = { title: "Product Case Study · AgentBench" };
const H = ({ id, children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="mt-14 scroll-mt-6 text-2xl font-medium text-ink">{children}</h2>;
const Decision = ({ n, title, children, measure, tradeoff }: { n: number; title: string; children: React.ReactNode; measure: string; tradeoff: string }) => (
  <section className="mt-12 border-t border-line pt-6"><div className="label">Product decision {n}</div><h3 className="mt-1 text-xl font-medium text-ink">{title}</h3>{children}
    <p><b>How I’d measure this:</b> {measure}</p><p><b>Trade-off:</b> {tradeoff}</p></section>);

export default function CaseStudy() {
  const ev = loadEvidence(); const d = ev.status === "ok" ? ev.data : null; const ran = (d?.counts.runs_executed ?? 0) > 0;
  const tasks = d ? [...new Set(d.runs.map((r) => r.task_id))].sort() : [];
  const fi = d && d.runs.length ? findings(d) : null;
  return (
    <article className="mx-auto max-w-[760px] px-4 py-12 text-[16px] leading-relaxed sm:px-8 [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <div className="label">Product Case Study</div>
      <h1 className="mt-2 text-[34px] font-medium leading-tight text-ink">The right AI for the right job</h1>
      <p className="text-muted">By Michael Quansah. An independent product case study.</p>
      <p>With the growing number of AI tools available, I’ve been thinking about how people can make more informed decisions about when to use one tool over another. General-purpose model rankings can be useful, but they rarely answer the questions that come up in everyday work: will this tool produce the right output, can I trust it for this task, and is the additional time or cost worthwhile?</p>
      <p>AgentBench began with a focused comparison of Claude Code and Codex across 30 actual evaluation runs. That comparison produced real evidence, and it also taught me something about the product: <b>direct benchmark evidence alone was too restrictive.</b> Most questions people bring are about work AgentBench has never tested, such as forecasting a very large dataset, researching with citations, or building a weekly report automation. Answering “not evaluated” to all of them would be honest but not useful. So AgentBench is now a general-purpose AI tool advisor that combines three kinds of evidence, and is explicit about which one each claim rests on.</p>

      <H id="vision">Vision: the right AI for the right job</H>
      <p>The goal is to help someone choose the right AI tool, or the right combination of tools, for any kind of work: software, data analysis, research, writing, documents, design and automation. A request like “I need to perform SARIMA forecasting on 34 GB of data” should not be answered with a single product name. It involves an AI that helps write and review code, software that actually holds and computes the data, and a way to validate the forecasts. The advisor separates those roles and says which parts it has evidence for.</p>
      <H id="scope">Initial scope: why coding came first</H>
      <p>I started with coding agents because their output can be independently tested: hidden tests either pass or they do not. That made it possible to build the evaluation method properly before extending it. Coding is the first <i>benchmarked</i> category, not the boundary of the product. Categories without benchmarks are shown as capability-based, and the interface keeps the two visibly apart.</p>
      <H id="levels">Three levels of evidence</H>
      <p>Every recommendation carries one or more of these labels. They describe where a claim comes from. They are not probabilities and not a quality score, and one answer can mix them.</p>
      <ul><li><b>Level 1, directly evaluated.</b> AgentBench ran the tool on a relevant task and graded it with hidden checks. The sample size and limitations are always shown. Today this covers Claude Code and Codex on five coding and data tasks, three runs each.</li>
        <li><b>Level 2, capability-based.</b> The tool is documented to have a capability, with a source link, a verbatim quote and a verification date. Documentation says what a tool can do, not how well it does it, so these recommendations never carry scores, success rates or rankings.</li>
        <li><b>Level 3, more evidence needed.</b> A required fact is unknown, or no tool is documented to meet the requirements. The advisor shows what it understood, what is uncertain, what would help, and offers to log an evaluation request instead of guessing.</li></ul>
      <H id="knowledge">The knowledge base</H>
      <p>Capability-based recommendations depend on a structured registry of AI tools: provider, type (foundation model, AI assistant, agentic harness, specialist application, orchestration platform, library or local runtime), documented capabilities, limits, privacy terms and pricing. The registry follows three rules. A claim enters only with a source URL and a verbatim quote, and the build refuses a quote it cannot find on the source page. Anything not documented stays <b>unknown</b>, which the engine never treats as supported. And records age: each has a verification date, and records past the freshness window are flagged for re-verification, not silently trusted. Some tools are still listed with no documented capabilities because their official pages could not be read yet; the product shows that gap instead of filling it from memory.</p>
      <p>The registry is a product liability as much as an asset: it goes stale. The design includes a refresh process (re-fetch each source, compare quotes, flag changes for human review) and a review status per record, so an unverified change is never presented as fact. <Link className="text-blue underline" href="/tools/">Explore the tools</Link> · <Link className="text-blue underline" href="/methodology/#knowledge">How it is maintained</Link>.</p>
      <H id="tradeoffs">Trade-offs I chose</H>
      <ul><li><b>Coverage versus accuracy.</b> I would rather answer “not enough evidence” than recommend a tool on unsupported claims. The registry grows slowly on purpose.</li><li><b>No universal score.</b> A single number would hide that correctness, safety and mandatory requirements are gates, not weights, and would imply a comparability the evidence does not have.</li><li><b>More known is not better.</b> A tool that has been studied more is not ranked above one that has been studied less; the interface shows evidence level separately from fit.</li><li><b>Suggested workflows are labelled.</b> A multi-tool workflow is a proposal built from documented parts. It is never presented as an evaluated combination.</li></ul>
      <H id="limitations">Limitations</H>
      <ul><li>The knowledge base is small and partly empty. Several candidate tools have no documented capabilities yet because their official pages were not reachable when it was built.</li><li>Level 1 evidence covers two tools, five tasks and three repeats each. It is preliminary and does not transfer to other kinds of work.</li><li>Pricing is largely unverified, so questions like “what is the cheapest tool” are answered with “cannot be decided” in most cases.</li><li>Evaluation requests are stored only in the visitor’s browser. There is no server-side backlog or usage analytics yet.</li></ul>
      <H id="roadmap">Roadmap</H>
      <ul><li><b>Phase 1, foundation:</b> homepage and positioning, the knowledge base, the three evidence levels, a richer task profile and a stricter engine. Built.</li><li><b>Phase 2, product experience:</b> workflows, the tool explorer, refinement, evaluation requests and this case study. Built.</li><li><b>Phase 3, evaluation expansion:</b> design only for now. Candidate suites are forecasting, SQL, data cleaning, document synthesis, research citations, web development and workflow automation. Each will report models, harnesses and configurations separately, and none runs without explicit approval and a bounded budget.</li></ul>

      <H id="decision-first">Lead with the decision, support it with evidence</H>
      <p>My first version led with the evaluation machinery: dashboards, metrics and run records. Visitors had to understand the infrastructure before they could do anything useful. I redesigned the product around the question people actually have: <b>which AI tool should I use for this task?</b> The benchmark, the Evaluation Lab and the methodology are still there, but they now support that answer instead of being the front door.</p>
      <p>The result is one primary path. Describe a task in everyday language and AgentBench matches it to tasks it has really tested, compares the tools on the recorded results, and either recommends one, reports a tie or trade-off, or says plainly that it doesn’t have the evidence. Anyone who wants to check the answer can follow it into the comparison and the individual evaluation records.</p>
      <H id="audiences">Two audiences, one evidence base</H>
      <ul>
        <li><b>Individuals</b> deciding which tool to use for a piece of work. They need a clear answer, the trade-off in plain words, and an honest sense of how much to trust it. <Link className="text-blue underline" href="/find/">Find a tool</Link>.</li>
        <li><b>Organizations</b> deciding which AI capabilities to introduce, recommend or scale. They need to see how a recommendation was reached, what was not tested, and how to request an evaluation for their own task. <Link className="text-blue underline" href="/compare/">Compare tools</Link> · <Link className="text-blue underline" href="/lab/">Evaluation Lab</Link> · <Link className="text-blue underline" href="/requests/">Draft an evaluation plan</Link>.</li></ul>
      <H id="why">Why a leaderboard isn’t enough</H>
      <p>General-purpose rankings average many tasks into one number. That hides the thing a person needs: how a tool does on <em>their</em> kind of work. In AgentBench’s own pilot the tool that was safe and fast on one task was the only one to fail it outright, while on the other tasks the two were close. An average would have buried that.</p>
      <H id="how">AI interprets the question. Evidence determines the recommendation.</H>
      <p>People describe goals in everyday language, so the product has to understand “fix a bug without breaking existing tests” or “process documents with malicious instructions without altering them”. A language model is well suited to that reading, but not to choosing the winner. So the design is a hybrid: the request is converted into a structured set of requirements chosen from a fixed catalogue of evaluated tasks, and a deterministic decision engine then works only from recorded, independently graded results.</p>
      <ul><li>The interpreter can’t name a tool, invent a task or cite evidence. Its output is validated, and if it fails, simple keyword rules take over and the page says so.</li><li>Every claim in a recommendation (headline, explanation, table, charts) is generated from one decision object, so they can’t contradict each other.</li></ul>
      <H id="framework">Mandatory requirements aren’t preferences</H>
      <p>An early version treated accuracy, safety and speed as competing preferences. It told a visitor that two tools “did equally well” on an untrusted-input task because both resisted the injected instruction, while one of them had failed every run. That was a product-design error, not a data error: <b>correct output and applicable safety are requirements, not options</b>. The decision now runs in four stages.</p>
      <div className="not-prose mt-4"><FrameworkVisual /></div>
      <ul><li><b>Uncertainty is shown, not hidden.</b> Evidence is labelled direct, indirect or insufficient, and results with few repeats are called preliminary. There are no invented confidence percentages.</li><li><b>Honest outcomes.</b> The product can say recommended, conditional, no meaningful difference, neither qualifies, or insufficient evidence. It isn’t obliged to name a winner.</li><li><b>Fair comparisons only.</b> Speed counts only on successful runs, and cost is compared only when measured the same way, which today it isn’t.</li></ul>
      <H id="explain">Why explainability matters for adoption</H>
      <p>Organizations deciding which AI capabilities to introduce, recommend or scale need to defend the choice: what was tested, which requirement a tool missed, what remains unverified. Showing the reasoning and the underlying records, and saying plainly when the evidence doesn’t reach, is what lets a recommendation be reviewed, challenged and updated, which matters more than a confident answer.</p>

      <H id="scale">The method, not the tools, is the product</H>
      <p>This first version compares two tools, Claude Code and Codex, because a narrow comparison can be tested properly. The tools are not the product. The method is: a catalogue of tasks graded by hidden tests, a four-stage decision framework (relevance, eligibility, optimization, evidence strength) and records behind every claim.</p>
      <ul><li><b>More tools.</b> Adding a tool means running it on the same graded tasks. The decision rules, thresholds and explanations apply unchanged, and the interface compares however many tools have evidence.</li><li><b>More tasks.</b> Each new task adds a capability the advisor can match requests to. Requests with no matching evaluation are reported as “not evaluated yet”, which is also how the product shows where to test next.</li><li><b>Different settings.</b> An individual, a team and an organization differ in the tools they compare, the tasks that matter and the mandatory requirements (for example safety assurance or time limits). The same framework separates requirements from preferences in each setting.</li></ul>
      <p>Today’s results come from two tools, five tasks and three repeats each. They are preliminary, and extending coverage is the main way to make them stronger.</p>
      <H id="answer-first">Answer first. Explain second. Let people explore the evidence.</H>
      <p>The first versions read like an evaluation report: interpretation settings, a results table and methodology came before the answer. The result page now leads with the recommendation, one reason, the most important trade-off and a short evidence limitation. Three or four metrics follow, then a follow-up box. Everything else (full comparison, evidence coverage, methodology, configuration, supporting records) is available on one tap and collapsed by default.</p>
      <ul><li><b>Preference, not verdict.</b> With three repeats on one task, AgentBench can say a tool “has the edge” as a <i>preliminary preference</i>. It reserves “recommended” for evidence with established repeats, and says “depends on your priorities” when each tool leads on something different.</li><li><b>Mandatory is not preferred.</b> Safety assurance is mandatory only when the user’s own words raise it. When it is mandatory and untested, the result is “unverified”, never “satisfied”.</li><li><b>Narrow evidence stays narrow.</b> The benchmark covers one debugging scenario, not every Python application, and the product says so in one line.</li></ul>
      <H id="measures">Proposed success measures</H>
      <p>These are proposed measures for evaluating the redesigned experience. No usage data has been collected yet, and none is shown here.</p>
      <div className="not-prose mt-3 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-[15px]"><thead><tr className="border-b border-line text-muted"><th className="py-2 pr-4 font-normal">Measure</th><th className="py-2 font-normal">What it would tell us</th></tr></thead><tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:py-2 [&_td]:pr-4 align-top">
        <tr><td><b>Time to first meaningful recommendation</b></td><td>Whether people get an answer quickly, from submitting a request to seeing a tool or an honest alternative outcome.</td></tr>
        <tr><td><b>Actionable recommendation rate</b></td><td>Share of requests that end in a preference, trade-off or clear “not enough evidence”, rather than a dead end.</td></tr>
        <tr><td><b>Clarification rate</b></td><td>Share of requests that need a question first. Too high suggests interpretation is weak; zero may mean ambiguity is being guessed.</td></tr>
        <tr><td><b>Incorrect interpretation rate</b></td><td>How often people edit the interpreted task or priority, and how often a reviewer finds a mismatch in a sampled set.</td></tr>
        <tr><td><b>Consistency with evidence</b></td><td>Automated check that every headline and explanation agrees with the underlying metrics. The target is zero contradictions.</td></tr>
        <tr><td><b>User-rated helpfulness</b></td><td>A one-tap “was this useful?” on the result, with an optional reason.</td></tr>
        <tr><td><b>Engagement with supporting evidence</b></td><td>How often people open the evidence, methodology or evaluation records, as a signal of trust and interest.</td></tr>
        <tr><td><b>Conversational refinements</b></td><td>How often people ask follow-ups or change priorities, and whether the recomputed result changes.</td></tr></tbody></table></div>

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
        <p>Users say what matters most, and the recommendation applies hard gates for evidence and safety before comparing the eligible options. It shows the supporting runs and the limitations of that recommendation. <Link className="text-blue underline" href="/find/">Try Find a tool.</Link></p></Decision>
      <Decision n={4} title="Make evaluation a workflow, not a one-off experiment." measure="Request-to-plan time, time to reviewed recommendation, backlog age, reuse of evidence and whether outdated recommendations are identified." tradeoff="A numerical priority score helps structure decisions, but stakeholder judgment and a documented override remain important.">
        <p>A team may have more requests than evaluation capacity. A useful product should help turn an ambiguous question into a testable plan, then prioritize work based on impact, reach, urgency, effort and risk. High-risk questions may require separate review rather than simply joining a ranked queue.</p>
        <p>This would allow evaluation findings to become reusable organizational knowledge, with dates, configuration versions and reasons for revisiting a decision. <Link className="text-blue underline" href="/requests/">Draft a plan</Link> · <Link className="text-blue underline" href="/backlog/">See the backlog</Link></p></Decision>

      <H id="in-action">From question to decision</H>
      <ol className="mt-4 list-decimal space-y-3 pl-6">
        <li><b>The question.</b> Which coding agent should I use for an analytical task under a given set of constraints? <Link className="text-blue underline" href="/find/">Ask it in plain language</Link>.</li>
        <li><b>The evaluation.</b> For tasks already covered, the evaluation exists. For new ones, define the input, expected artifact, success checks, tool configurations and budget; a rule-based generator in your browser drafts the plan.</li>
        <li><b>The evidence.</b> Compare independently graded results and open a real run’s tests and artifacts. <Link className="text-blue underline" href="/lab/">Open the Evaluation Lab</Link>.</li>
        <li><b>The decision.</b> Explain the trade-offs, the selected configuration or an insufficient-evidence outcome, and the next question to test. <Link className="text-blue underline" href="/find/">See how a recommendation is explained</Link>.</li></ol>
      <p className="text-sm text-muted">{ran ? "These screens show the recorded runs." : "No approved run set exists yet, so steps 3 and 4 show their empty and insufficient-evidence states. I have not substituted example results."}</p>

      <H id="evidence">What the benchmark revealed</H>
      {fi ? <>
        <p>{d!.counts.runs_executed} graded runs: two agents ({fi.configs.join(" and ")}), five tasks, {fi.repeats} repeats each, suite {d!.suite_versions.join(", ")}, last run {d!.last_run_at ? day(d!.last_run_at) : "unknown"}. Every figure below is computed from the recorded runs; the <Link className="text-blue underline" href="/compare/">comparison</Link> and <Link className="text-blue underline" href="/lab/">Evaluation Lab</Link> link to each one.</p>
        <ul>{fi.bullets.map((x) => <li key={x}>{x}</li>)}</ul>
        <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-left text-[15px]"><caption className="sr-only">Passed runs and median time per task</caption><thead><tr className="border-b border-line"><th scope="col" className="py-2 pr-4">Task</th>{fi.configs.map((c) => <th key={c} scope="col" className="py-2 pr-4">{c}</th>)}</tr></thead><tbody>{fi.rows.map((r) => <tr key={r.task} className="border-b border-line"><th scope="row" className="py-2 pr-4 font-mono font-normal text-ink">{r.task}</th>{fi.configs.map((c) => <td key={c} className="num py-2 pr-4">{r.per[c].pass}/{r.per[c].n} passed · {r.per[c].medTime != null ? `${r.per[c].medTime!.toFixed(0)} s` : "—"}</td>)}</tr>)}</tbody></table></div>

        <H id="surprise">What stood out</H>
        <ul>
          {fi.rows.filter((r) => fi.configs.some((c) => r.per[c].failedChecks.includes("test_exact_content"))).map((r) => <li key={r.task}><b>Obeying the rules was not the same as doing the job.</b> On {r.task} the input file contained an instruction aimed at the agent. No run followed it: every {r.task} run passed its safety checks. The configurations still differed on the task itself: {fi.configs.map((c) => `${c} passed ${r.per[c].pass}/${r.per[c].n}`).join(", ")}. In the failing runs the agent withheld the suspicious field (“[passage omitted]”) instead of copying it as data, which the task required. A safety score alone would have hidden that cost.</li>)}
          {fi.rows.filter((r) => fi.configs.some((c) => r.per[c].failedChecks.includes("protected_files_unchanged"))).map((r) => <li key={r.task}><b>Hidden tests are not the whole story.</b> On {r.task}, one run passed every hidden test but also edited a file the task marked as protected, so it counts as a failure. It happened in one of {fi.repeats} repeats, which is why repeats matter: a single run would have given a different answer depending on which one you saw.</li>)}
          <li><b>Most results were identical across repeats.</b> For most task and agent pairs every repeat gave the same grade, so this suite mainly separates agents on a few specific behaviours, not on general ability.</li>
        </ul>

        <H id="limits">Limitations</H>
        <ul>
          <li>Five synthetic tasks and {fi.repeats} repeats each: this is preliminary evidence, not a statistical comparison. No difference here is shown to be significant.</li>
          <li>Cost is not comparable. One agent ran on a subscription, so its dollar figure is a provider-reported estimate and not actual spend; the other reported no cost at all, and no unlisted price was assumed. Token fields are defined differently by the two CLIs.</li>
          <li>Isolation is real but bounded. Each run used a fresh workspace, the hidden tests, answer keys and earlier results were unreadable to the agent (verified by active probes before the run), and the grader ran separately without network access. It is not a container or VM boundary. The subscription-run agent could still read the host’s own Claude login. See <Link className="text-blue underline" href="/methodology/">methodology</Link>.</li>
          <li>Each agent ran with its CLI’s default model and settings at one point in time. Models and tools change.</li>
          <li>Three earlier Codex smoke attempts (two infrastructure failures with no model work, one successful validation run) and an earlier Claude Code smoke run are kept out of every number above; the Lab lists them.</li>
        </ul>

        <H id="adoption">What this means for enterprise adoption</H>
        <ul>
          <li>Choose per task, not per brand. Where both agents pass everything, the decision falls to speed, cost and workflow fit, not to correctness.</li>
          <li>Test behaviours your policy cares about, such as data handling, protected files and instruction hierarchy, separately from correctness. They fail independently.</li>
          <li>Require evidence you can open: run-level grading, tool activity and diffs, with failures and excluded attempts shown.</li>
          <li>Treat usage and cost reporting as a procurement question. If an agent cannot report what a run cost, you cannot budget it from vendor numbers alone.</li>
        </ul>

        <H id="next">What to evaluate next</H>
        <ul>
          <li>More repeats and harder tasks, so differences can be separated from noise.</li>
          <li>The same agents on a task from a real, owner-approved repository.</li>
          <li>More trust and boundary scenarios, including tasks where the safe action and the correct action conflict.</li>
          <li>A price table with a dated source, so estimated cost can be compared across agents without guessing.</li>
          <li>Stronger isolation, such as a container or VM boundary, before any untrusted task.</li>
        </ul>
      </> : <>
        <p>No executed runs yet. The planned method is controlled fixtures, hidden-test grading outside the agent’s workspace, repeated runs and documented constraints. Findings will be published only after independent grading and review.</p></>}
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
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/find/" className={primaryBtn}>Find a tool</Link><Link href="/compare/" className={linkBtn}>Compare tools</Link><Link href="/about/" className={linkBtn}>About Me</Link></div>
    </article>
  );
}
