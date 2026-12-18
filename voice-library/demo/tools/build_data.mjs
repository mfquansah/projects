// Build public/data/ from the authored scripts and the audio timings.
//   node tools/build_data.mjs                 real build: needs content/timings.json (from make_audio.py) and the model in public/models
//   node tools/build_data.mjs --no-embeddings keyword-only data (no model needed)
//   node tools/build_data.mjs --out DIR       write somewhere else (used by tests and dev checks)
//   node tools/build_data.mjs --estimate      DEV ONLY: invent timings from word counts. Never commit the output.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildIndex, attachEmbeddings, related } from "../public/js/search.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const arg = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const out = path.resolve(arg("--out", path.join(root, "public/data")));
const MODEL = "Xenova/all-MiniLM-L6-v2";

const src = JSON.parse(fs.readFileSync(path.join(root, "content/recordings.json"), "utf8")).recordings;
const timingsFile = path.join(root, "content/timings.json");
const timings = flag("--estimate") ? null : JSON.parse(fs.readFileSync(timingsFile, "utf8"));

const recordings = src.map((r) => {
  let segs, durationS, peaks = [];
  if (timings) {
    const t = timings[r.id];
    if (!t) throw new Error(`No timings for ${r.id}: run tools/make_audio.py`);
    if (t.segments.length !== r.segments.length) throw new Error(`${r.id}: ${t.segments.length} timed segments but ${r.segments.length} scripted`);
    segs = t.segments; durationS = t.durationS; peaks = t.peaks;
  } else {
    let t = 0.45; segs = r.segments.map(([, text]) => { const d = text.split(/\s+/).length * 0.4; const s = { start: +t.toFixed(2), end: +(t + d).toFixed(2) }; t += d + 0.5; return s; });
    durationS = +(t + 0.5).toFixed(2);
  }
  const multi = new Set(r.segments.map(([s]) => s)).size > 1;
  return {
    id: r.id, file: r.file, title: r.title, recordedAt: r.recordedAt, topic: r.topic, tags: r.tags, summary: r.summary,
    audio: `audio/${r.id}.m4a`, durationS, peaks, transcriptSource: "prepared-script", related: [],
    segments: r.segments.map(([spk, text], i) => ({ start: segs[i].start, end: segs[i].end, text, ...(multi ? { speaker: spk } : {}) })),
  };
});
const library = { version: 1, generatedAt: new Date().toISOString(), fictional: true, transcriptSource: "Prepared from the scripts used to make the audio. Not measured transcription.", recordings };
const index = buildIndex(library);

fs.mkdirSync(out, { recursive: true });
if (!flag("--no-embeddings")) {
  const { pipeline, env } = await import(pathToFileURL(path.join(root, "node_modules/@xenova/transformers/src/transformers.js")).href);
  env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = path.join(root, "public/models") + "/";
  const extractor = await pipeline("feature-extraction", MODEL, { quantized: true });
  const texts = index.segs.map((s) => s.text), dim = 384, flat = new Float32Array(texts.length * dim);
  for (let i = 0; i < texts.length; i += 16) {
    const batch = texts.slice(i, i + 16);
    const res = await extractor(batch, { pooling: "mean", normalize: true });
    flat.set(res.data, i * dim);
  }
  attachEmbeddings(index, flat, dim);
  fs.writeFileSync(path.join(out, "embeddings.bin"), Buffer.from(flat.buffer));
  library.embedding = { model: MODEL, dim, count: texts.length, file: "embeddings.bin", quantized: true };
}
// Related recordings: nearest neighbours by average segment embedding (shared tags when there are no embeddings), at most 3.
for (const r of library.recordings) r.related = related(index, r.id, 3);
fs.writeFileSync(path.join(out, "library.json"), JSON.stringify(library));
fs.copyFileSync(path.join(root, "content/eval-queries.json"), path.join(out, "eval-queries.json"));
console.log(`Wrote ${recordings.length} recordings, ${index.N} segments${library.embedding ? ", embeddings (" + MODEL + ")" : ", no embeddings"} to ${path.relative(root, out) || "."}`);
