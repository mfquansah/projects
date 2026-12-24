// Picks the browser test that matches the build: the empty-state test for an export with no runs, the populated test otherwise.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { spawnSync } from "node:child_process";
const d = path.dirname(fileURLToPath(import.meta.url)); const e = JSON.parse(fs.readFileSync(path.join(d, "..", "out/evidence/export.json"), "utf8"));
const r = spawnSync("node", [path.join(d, e.runs.length ? "populated.mjs" : "empty-states.mjs")], { stdio: "inherit" }); process.exit(r.status ?? 1);
