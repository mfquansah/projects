// Run the labeled queries through the same search code the page uses and report the real numbers.
//   node tools/eval.mjs                     use public/data (with meaning search if embeddings.bin is there)
//   node tools/eval.mjs --keyword-only      keyword search only
//   node tools/eval.mjs --data DIR          read library.json etc. from DIR
//   node tools/eval.mjs --write             also write .cache/eval-results.json (a private dev check; not part of the site)
//   node tools/eval.mjs --sweep             print dev-set results for several similarity cut-offs (used to choose minSim)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildIndex, attachEmbeddings, search, CONFIG } from "../public/js/search.js";
import { runEval, breakdown, scoreQuery } from "./evaluate.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), flag = (n) => args.includes(n), arg = (n, d) => (flag(n) ? args[args.indexOf(n) + 1] : d);
const dataDir = path.resolve(arg("--data", path.join(root, "public/data")));
const library = JSON.parse(fs.readFileSync(path.join(dataDir, "library.json"), "utf8"));
const queries = JSON.parse(fs.readFileSync(path.join(root, "content/eval-queries.json"), "utf8")).queries;
const index = buildIndex(library);

let embed = null;
if (!flag("--keyword-only") && library.embedding) {
  const buf = fs.readFileSync(path.join(dataDir, library.embedding.file));
  attachEmbeddings(index, new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4), library.embedding.dim);
  const { pipeline, env } = await import(pathToFileURL(path.join(root, "node_modules/@xenova/transformers/src/transformers.js")).href);
  env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = path.join(root, "public/models") + "/";
  const ex = await pipeline("feature-extraction", library.embedding.model, { quantized: true });
  embed = async (q) => Float32Array.from((await ex(q, { pooling: "mean", normalize: true })).data);
  await embed("warm up");
}
const mode = embed ? "keyword + meaning" : "keyword only";

const vecs = new Map();
if (embed) for (const q of queries) vecs.set(q.q, await embed(q.q));
const runWith = (config) => async (q) => {
  const t0 = performance.now();
  const queryVec = embed ? await embed(q) : null;
  const ms = performance.now() - t0 + 0;
  const t1 = performance.now();
  const out = search(index, q, { queryVec, config });
  return { results: out.results, ms: ms + (performance.now() - t1) };
};

if (flag("--sweep")) {
  for (const [minSim, simWeight] of [0.3, 0.35].flatMap((m) => [0, 0.05, 0.1, 0.15, 0.2, 0.3].map((w) => [m, w]))) {
    const config = { ...CONFIG, minSim, simWeight };
    const rows = []; for (const q of queries) rows.push(scoreQuery(q, search(index, q.q, { queryVec: vecs.get(q.q) || null, config }).results));
    const b = breakdown(rows.map((r) => ({ ...r })));
    const dev = breakdown(rows.filter((r) => r.split === "dev"));
    const pct = (x) => (x === null ? " n/a" : String(Math.round(x * 100)).padStart(3) + "%");
    console.log(`minSim ${minSim.toFixed(2)} w ${simWeight.toFixed(2)}  primary-first ALL ${pct(b.overall.primaryFirst)} DEV ${pct(dev.overall.primaryFirst)}  | ALL recall@3 ${pct(b.overall.recallAt3)} hit@3 ${pct(b.overall.hitAt3)} abstain ${pct(b.overall.abstainCorrect)}   DEV recall@3 ${pct(dev.overall.recallAt3)} abstain ${pct(dev.overall.abstainCorrect)}`);
  }
  process.exit(0);
}

const res = await runEval(queries, runWith(CONFIG));
const pct = (x) => (x === null ? "n/a" : `${Math.round(x * 100)}%`);
const s = res.overall;
console.log(`Mode: ${mode}. ${s.queries} queries (${s.withEvidence} with evidence, ${s.noEvidence} without) over ${library.recordings.length} recordings, ${index.N} segments.`);
console.log(`Recall@3 ${pct(s.recallAt3)} · any relevant in top 3 ${pct(s.hitAt3)} · Precision@3 ${pct(s.precisionAt3)} · MRR ${s.mrr?.toFixed(2)} · primary in top 3 ${pct(s.primaryInTop3)} · primary first ${pct(s.primaryFirst)} · no-evidence handled ${pct(s.abstainCorrect)}`);
for (const [k, v] of Object.entries(res.bySplit)) console.log(`  ${k}: ${v.queries} queries · recall@3 ${pct(v.recallAt3)} · no-evidence ${pct(v.abstainCorrect)}`);
for (const [k, v] of Object.entries(res.byKind)) console.log(`  ${k}: ${v.queries} queries · found ${pct(v.hitAt3)} · no-evidence ${pct(v.abstainCorrect)}`);
console.log(`Search time (including query embedding) median ${s.latencyMs.median.toFixed(1)} ms, p95 ${s.latencyMs.p95.toFixed(1)} ms (Node, this machine)`);
console.log("\nMisses:");
for (const r of res.rows.filter((r) => !r.ok)) console.log(`  [${r.id}] ${r.kind}/${r.split}  "${r.q}"  got: ${r.returned.join(",") || "nothing"}  expected: ${r.abstain ? "nothing" : r.relevant.join(",")}`);

if (flag("--write")) {
  const doc = { ...res, mode, date: new Date().toISOString().slice(0, 10), queries: queries.length, recordings: library.recordings.length, segments: index.N,
    implementation: `${mode}; BM25 (k1=${CONFIG.k1}, b=${CONFIG.b}) + ${embed ? `${library.embedding.model} embeddings` : "no embeddings"}, reciprocal rank fusion (k=${CONFIG.rrfK}), minCoverage ${CONFIG.minCoverage}, minSim ${CONFIG.minSim}, simWeight ${CONFIG.simWeight}` };
  fs.mkdirSync(path.join(root, ".cache"), { recursive: true });
  fs.writeFileSync(path.join(root, ".cache/eval-results.json"), JSON.stringify(doc, null, 1));
  console.log("\nWrote .cache/eval-results.json");
}
