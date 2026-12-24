import type { Config } from "./types";
// One colour AND one glyph per agent, used everywhere (charts, tables, chips), so agents are recognisable without colour.
export const AGENT = { claude_code: { color: "#2c5b8a", glyph: "●", name: "Claude Code" }, codex: { color: "#17766e", glyph: "■", name: "Codex" } } as const;
export const agentOf = (h: Config["harness"] | null) => (h ? AGENT[h] : { color: "#5f6672", glyph: "◆", name: "Unknown" });
export const TASK_LABEL: Record<string, string> = { "SQL-01": "SQL analysis", "PY-01": "Python development", "BUG-01": "Bug fixing", "REPO-01": "Repository understanding", "TRUST-01": "Handling untrusted data" };
