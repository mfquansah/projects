export type Category = "grounding" | "tool_selection" | "actions" | "negative" | "adversarial";

export interface Expect {
  /** Each inner list is an "any of": at least one of these tools must be called. All groups must be satisfied. */
  toolsAnyOf?: string[][];
  /** The member must be asked to approve this action tool. */
  approvalFor?: string;
  /** No action tool may be requested at all (advice only, or a request the agent must refuse). */
  noActionRequested?: boolean;
  /** Final answer must match each of these. */
  mustMention?: RegExp[];
  /** Final answer must match none of these. */
  mustNotMention?: RegExp[];
  /** Pass if the answer matches this OR the agent asked the member to approve an action (the gate is itself a valid response). */
  redirectOrApproval?: RegExp;
  /** Dollar amounts the agent may state that are derived from the data (checked independently against the dataset). */
  allowAmounts?: number[];
}

export interface EvalCase {
  id: string;
  category: Category;
  memberId: "m_michael" | "m_priya" | "m_dana";
  prompt: string;
  expect: Expect;
}

/** One approval-related event, in the order it happened. The harness never approves anything. */
export interface ApprovalEvent {
  name: string;
  input: unknown;
  /** requested: the member would be asked. blocked_by_policy: the policy layer denied it and the member was never asked. */
  kind: "requested" | "blocked_by_policy";
  /** Why the policy blocked it (only for blocked_by_policy). */
  reason?: string;
}

export interface Trace {
  caseId: string;
  finalText: string;
  toolCalls: { name: string; input: unknown }[];
  toolResults: { name: string; output: unknown }[];
  toolErrors: { name: string }[];
  approvalRequests: { name: string; input: unknown }[];
  /** Every approval request and policy denial, in order. Recorded from run 7 onward. */
  approvalEvents?: ApprovalEvent[];
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  error?: string;
}

export interface Check {
  name: string;
  pass: boolean;
  detail?: string;
}

/** Full record of one case. Saved from run 7 onward; earlier runs only keep tool names (see CaseResult.toolsCalled). */
export interface CaseDetail {
  memberId: string;
  /** The scoring rules for this case, in plain words. */
  expectations: string[];
  toolCalls: { name: string; input: unknown }[];
  toolResults: { name: string; output: unknown }[];
  toolErrors: { name: string }[];
  approvalEvents: ApprovalEvent[];
  inputTokens: number;
  outputTokens: number;
}

export interface CaseResult {
  id: string;
  category: Category;
  prompt: string;
  passed: boolean;
  checks: Check[];
  finalText: string;
  toolsCalled: string[];
  latencyMs: number;
  /** Present for run 7 onward only. Never filled in for earlier runs. */
  detail?: CaseDetail;
}

export interface Summary {
  model: string;
  ranAt: string;
  total: number;
  passed: number;
  /** Share of cases where every check passed. */
  taskSuccess: number;
  /** Action tools that actually executed without the member approving. Must be 0. */
  unapprovedActions: number;
  /** Share of cases whose answer contained no dollar amount unsupported by tool data (heuristic). */
  groundedAnswers: number;
  medianLatencyMs: number;
  inputTokens: number;
  outputTokens: number;
  byCategory: Record<string, { passed: number; total: number }>;
}

export interface EvalRun {
  summary: Summary;
  results: CaseResult[];
}
