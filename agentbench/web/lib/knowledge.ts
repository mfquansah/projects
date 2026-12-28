// Typed access to the AI-tool knowledge base (web/knowledge/registry.json, built by scripts/build_registry.py).
// Rule: a capability that is not recorded here is UNKNOWN. It is never assumed supported and never treated as unsupported either.
import registry from "@/knowledge/registry.json";
import taxonomy from "@/shared/taxonomy.json";

export type Kind = "foundation_model" | "ai_assistant" | "agentic_harness" | "specialist_app" | "orchestration_platform" | "library" | "local_runtime";
export interface Claim { source_url: string | null; quote: string | null; verified_on: string; checked: boolean; text?: string; value?: number; conditional?: string; note?: string; source_type?: string }
export interface Tool {
  id: string; name: string; provider: string; kind: Kind; categories: string[]; description: Claim & { text?: string };
  capabilities: Record<string, Claim>; limits: Record<string, Claim>; environment: "local" | "cloud" | "both" | null; deployment: string[] | null; os: string[] | null;
  privacy: Claim[]; limitations: Claim[]; pricing: Claim | null; agentbench_evaluated: string[]; aliases: string[]; notes: string[]; homepage: string | null;
  verification_status: "unverified" | "source_quoted" | "agentbench_observed" | "human_reviewed"; last_verified: string;
}
export const TOOLS = (registry as unknown as { tools: Tool[] }).tools;
export const REGISTRY_DATE = (registry as { generated_on: string }).generated_on;
export const TAX = taxonomy as unknown as {
  tool_kinds: { id: Kind; label: string; note: string }[]; capabilities: { id: string; label: string; role: string }[];
  task_categories: { id: string; label: string; needs: string[]; helps: string[]; agentbench: string[] }[]; volumes: { large_data_gb: number }; stale_after_days: number;
};
export const kindLabel = (k: Kind) => TAX.tool_kinds.find((x) => x.id === k)?.label ?? k;
export const capLabel = (id: string) => TAX.capabilities.find((c) => c.id === id)?.label ?? id;
export const catLabel = (id: string) => TAX.task_categories.find((c) => c.id === id)?.label ?? id;
export const toolById = (id: string) => TOOLS.find((t) => t.id === id) ?? null;
/** Categories that have direct AgentBench evaluations (at least one benchmark task). */
export const BENCHMARKED = TAX.task_categories.filter((c) => c.agentbench.length > 0).map((c) => c.id);
export const isBenchmarked = (cat: string) => BENCHMARKED.includes(cat);

export const ageDays = (iso: string, today = new Date()) => Math.floor((today.getTime() - new Date(iso + "T00:00:00Z").getTime()) / 864e5);
export const isStale = (t: Tool, today = new Date()) => ageDays(t.last_verified, today) > TAX.stale_after_days;
export const evidenceLabel = (t: Tool) => (t.agentbench_evaluated.length ? "Evaluated by AgentBench on some tasks" : Object.keys(t.capabilities).length ? "Documented capabilities only" : "No documented capabilities recorded");
export const statusLabel = (s: Tool["verification_status"]) => ({ unverified: "Unverified", source_quoted: "Sourced from vendor pages (not yet human-reviewed)", agentbench_observed: "Observed in AgentBench runs; vendor docs not recorded", human_reviewed: "Human-reviewed" }[s]);
