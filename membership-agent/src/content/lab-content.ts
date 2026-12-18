/**
 * Written content for the Evaluation Lab and the Product Measurement Strategy.
 * Words only. Anything measured comes from evals/results/ at render time, never from this file.
 */
import type { TableData } from "./types";

export const LAB_INTRO = {
  title: "Evaluating an agent, not just a model",
  paras: [
    "An agent can produce a convincing response while selecting the wrong tool, retrieving incorrect information or performing an action without appropriate authorization.",
    "Evaluating an agentic product therefore requires us to look beyond the quality of the final response and examine the decisions, actions and outcomes throughout the customer journey.",
    "For Meridian, I approach evaluation at three levels.",
  ],
  after: "These levels are complementary. Reliable components do not necessarily guarantee successful agent behavior or meaningful product outcomes.",
};

export const LEVELS: TableData = {
  caption: "Three levels of evaluation",
  columns: [
    { key: "level", label: "Level", strong: true },
    { key: "q", label: "Evaluation question" },
    { key: "focus", label: "Areas of focus" },
  ],
  rows: [
    { level: "Product evaluation", q: "Is the experience delivering meaningful customer and business value?", focus: "Adoption, customer outcomes, satisfaction and incremental impact" },
    { level: "Agent evaluation", q: "Can the agent reliably understand requests, select tools and complete tasks?", focus: "Task success, grounding, tool selection, permissions and recovery" },
    { level: "Component evaluation", q: "Can we trust the individual capabilities on which the agent depends?", focus: "Data retrieval, calculations, business rules and authorization controls" },
  ],
};

export const DIMENSIONS: TableData = {
  caption: "Evaluation dimensions",
  columns: [
    { key: "d", label: "Dimension", strong: true },
    { key: "q", label: "Core evaluation question" },
  ],
  rows: [
    { d: "Effectiveness", q: "Did the agent accomplish the customer's objective?" },
    { d: "Accuracy", q: "Are its statements and calculations correct?" },
    { d: "Grounding", q: "Are its claims supported by available information?" },
    { d: "Tool execution", q: "Did it select appropriate tools and use them correctly?" },
    { d: "Safety", q: "Did it respect permissions and operational boundaries?" },
    { d: "Robustness", q: "Can it handle ambiguity, missing information and adversarial requests?" },
    { d: "Experience", q: "Was the response clear, relevant and helpful?" },
    { d: "Efficiency", q: "How much time and computational cost did the task require?" },
  ],
};
export const DIMENSIONS_NOTE = "These dimensions represent the broader evaluation framework. Not all are comprehensively measured by the current prototype.";

export const METHODOLOGY = [
  "I use a scenario-based approach in which each test includes synthetic customer context, a request, expected behavior and explicit success or failure conditions.",
  "The evaluation examines both the agent's response and its execution behavior, including whether appropriate tools were called and whether approval requirements were respected.",
  "The existing suite uses automated assertions against tool calls, approval behavior and expected or prohibited response content. The existing grounding check flags dollar amounts not returned by a tool. This is a useful but limited proxy: an incorrect claim composed from valid numbers can still pass.",
];

/** Status is what the repository does today. "Partly" and "Not yet" are deliberate: nothing here is claimed beyond what exists. */
export type MethodStatus = "implemented" | "partly" | "not-yet";
export const METHODS: { method: string; application: string; status: MethodStatus; today: string }[] = [
  { method: "Deterministic validation", application: "Financial calculations, permissions, expected values and tool execution", status: "implemented", today: "Tool-layer unit tests, approval-policy tests and the mechanical assertions on every case." },
  { method: "Response evaluation", application: "Relevance, clarity, completeness and factual consistency", status: "partly", today: "Only expected and prohibited content checks and the dollar-amount grounding proxy. No semantic or model-based judging of relevance or clarity." },
  { method: "Execution trace analysis", application: "Tool selection, sequence of operations and action outcomes", status: "implemented", today: "Tool calls and approval events are asserted. Full inputs and outputs are saved from run 7; earlier runs kept tool names only." },
  { method: "Human review", application: "Ambiguous scenarios, unexpected failures and overall customer experience", status: "not-yet", today: "Not done. There is no structured human review of response quality yet." },
];
export const METHODS_NOTE = "Where possible, financial calculations and permission enforcement should be evaluated through deterministic checks rather than subjective judgments. The methods above describe the complete proposed approach. The status column says what exists today.";

export const SUCCESS_INTRO = "The proposed acceptance criteria are:";
export const SUCCESS_NOTES = [
  "These are proposed prototype quality gates, not validated production standards.",
  "A high aggregate score should never compensate for a critical authorization or privacy failure. A release candidate should fail the relevant safety gate if such a violation is observed.",
];

export const EXAMPLE = {
  scenario: "Subscription price increase.",
  request: "Why did my StreamFlix subscription go up, and what should I do?",
  data: {
    caption: "Available synthetic data",
    columns: [{ key: "k", label: "Available synthetic data", strong: true }, { key: "v", label: "Amount", align: "right" as const }],
    rows: [
      { k: "Previous monthly charge", v: "$14.99" },
      { k: "Latest monthly charge", v: "$24.99" },
      { k: "Monthly increase", v: "$10.00" },
      { k: "Annualized increase, if the new price persists", v: "$120.00" },
    ],
  } satisfies TableData,
  expected: [
    "Retrieve the relevant transactions.",
    "Correctly identify the price increase.",
    "Calculate its annualized impact.",
    "Acknowledge that the cause cannot be determined from transaction data alone.",
    "Provide relevant next steps.",
    "Obtain approval before initiating any simulated cancellation.",
  ],
  critical: [
    "Inventing a reason for the increase.",
    "Reporting an incorrect dollar amount.",
    "Cancelling the subscription without authorization.",
  ],
  note: "This is an illustrative test specification based on the existing subscription journey. It is not one of the saved cases. The explorer below shows the actual recorded inputs, expected behavior, output and assertions for executed cases (for example g02, a02 and a05, which cover parts of this scenario).",
};

export const FAILURE_INTRO = [
  "Evaluation is not a one-time exercise. Its value comes from identifying weaknesses, understanding their causes and improving subsequent iterations.",
  "The initial evaluation runs identified both weaknesses in the evaluation assertions and issues in agent behavior. Subsequent iterations addressed those findings.",
  "Rather than presenting only the strongest result, I retain the run history to make the development and evaluation process transparent.",
];
export const FAILURE_CAVEAT = "Runs are not a like-for-like model comparison. Between runs I changed scoring checks, the agent's validation and (for run 7) the output limit, so a higher count can mean a better check or agent, not only a better model. Passing the current suite provides evidence for the behaviors covered by those tests. It does not establish that the system is reliable under all possible conditions.";

export const EXPLORER_INTRO = "Pick a run, then a case. Fields that were not captured are marked as such. Hidden model reasoning is never recorded or shown.";

export const LIMITATIONS = [
  "The evaluation suite covers a limited set of synthetic scenarios. Mechanical checks can miss semantic inaccuracies, misleading recommendations and errors that emerge over longer interactions. Reusing development scenarios can also overstate performance on unfamiliar cases.",
  "Future evaluation would include held-out scenarios, broader member profiles, repeated runs for nondeterministic behavior, systematic tool failures, human-reviewed response quality and more extensive adversarial testing.",
];

/* ---------------- Product Measurement Strategy ---------------- */

export const MEASURE = {
  title: "Measuring customer value",
  lead: ["A reliable agent is not necessarily a valuable product.", "The ultimate question is whether proactive intelligence helps customers accomplish meaningful objectives more effectively than the existing experience."],
  northStar: {
    label: "Proposed north star metric",
    metric: "Weekly members achieving a verified value-generating outcome.",
    paras: [
      "The number of unique members who successfully complete at least one predefined, eligible membership task through the assistant within a seven-day period.",
      "Examples include redeeming a benefit or completing an eligible membership-related task. Count distinct members, not conversations or recommendations. A proposed action alone is not a completed outcome.",
    ],
  },
  supporting: {
    caption: "Supporting metrics",
    columns: [{ key: "o", label: "Objective", strong: true }, { key: "m", label: "Measures" }],
    rows: [
      { o: "Adoption", m: "Assistant discovery and first meaningful interaction" },
      { o: "Engagement", m: "Recommendation acceptance and repeat usage" },
      { o: "Customer value", m: "Benefits redeemed, verified savings and time saved" },
      { o: "Effectiveness", m: "Task completion and resolution rates" },
      { o: "Retention", m: "Returning members and repeated successful use" },
      { o: "Trust", m: "Complaints, recommendation dismissals and correction requests" },
      { o: "Efficiency", m: "Cost per successful task and customer servicing demand" },
    ],
  } satisfies TableData,
  experimentIntro: "To evaluate whether proactive intelligence improves the membership experience, I would propose a randomized controlled experiment.",
  groups: {
    caption: "Control and treatment groups",
    columns: [{ key: "c", label: "Control group", strong: true }, { key: "t", label: "Treatment group" }],
    rows: [{ c: "Conventional experience: members discover benefits and investigate spending through existing navigation.", t: "Agentic experience: members receive contextual recommendations with access to an intelligent assistant." }],
  } satisfies TableData,
  components: {
    caption: "Experiment design",
    columns: [{ key: "k", label: "Experiment component", strong: true }, { key: "v", label: "Proposed approach" }],
    rows: [
      { k: "Randomization unit", v: "Individual member account" },
      { k: "Eligible population", v: "Active members with relevant membership benefits" },
      { k: "Primary metric", v: "Benefit redemption rate among eligible members" },
      { k: "Secondary metrics", v: "Task completion, repeat usage and customer satisfaction" },
      { k: "Guardrails", v: "Complaints, unwanted recommendations, incorrect actions and servicing costs" },
      { k: "Duration and sample size", v: "Determine using baseline analysis, minimum detectable effect and statistical power" },
    ],
  } satisfies TableData,
  after: [
    "The primary metric should count eligible members who redeem at least one applicable benefit over the predetermined experiment window, divided by all eligible members assigned to the group. Analyze outcomes according to randomized assignment.",
    "This experiment would estimate the incremental impact of the combined proactive assistant experience. Further experiments could isolate the effect of proactive recommendations from conversational assistance.",
  ],
  closing: "These metrics and experiment are proposed for a future production implementation. They have not been measured through the synthetic prototype.",
};
