import { readFileSync } from "node:fs";
import path from "node:path";
import type { EvidenceExport, Loaded } from "./types";

const SUPPORTED = "0.1";

/** Build-time loader (static export). Never throws: a bad or missing file becomes an explicit error state, not fake data. */
export function loadEvidence(): Loaded {
  // AGENTBENCH_EXPORT_PATH exists only so tests can render a clearly labeled SYNTHETIC export; it is never set for deploys.
  const file = process.env.AGENTBENCH_EXPORT_PATH ?? path.join(process.cwd(), "public", "evidence", "export.json");
  let raw: string;
  try { raw = readFileSync(file, "utf8"); } catch { return { status: "missing", message: "No evidence export was found at build time." }; }
  let d: EvidenceExport;
  try { d = JSON.parse(raw); } catch { return { status: "invalid", message: "The evidence export is not valid JSON." }; }
  if (d?.schema_version !== SUPPORTED) return { status: "invalid", message: `Unsupported export schema version: ${String(d?.schema_version)} (expected ${SUPPORTED}).` };
  if (!Array.isArray(d.runs) || !Array.isArray(d.configs) || typeof d.aggregates !== "object" || !d.counts) return { status: "invalid", message: "The evidence export is missing required sections." };
  return { status: "ok", data: d, synthetic: d.runs.some((r) => r.run_id.startsWith("TEST-")) };
}
