import test from "node:test";
import assert from "node:assert/strict";
import { stem, terms, buildIndex, attachEmbeddings, search, CONFIG } from "../public/js/search.js";
import { scoreQuery, summarise, percentile } from "../public/js/evaluate.js";

const lib = {
  recordings: [
    { id: "a", title: "Solar co-op", tags: ["solar"], segments: [
      { start: 0, end: 3, text: "Villages could own small solar systems together." },
      { start: 4, end: 7, text: "The vaccine fridge never loses power at noon." },
      { start: 8, end: 11, text: "Who maintains the panels after the first year?" }] },
    { id: "b", title: "Launch", tags: ["launch"], segments: [
      { start: 0, end: 3, text: "The public launch moves to the sixteenth of April." },
      { start: 4, end: 7, text: "Pricing still needs sign off from finance." }] },
    { id: "c", title: "Tap", tags: ["home"], segments: [
      { start: 0, end: 3, text: "The kitchen tap is dripping again." }] },
  ],
};

test("stemming is consistent and gentle", () => {
  assert.equal(stem("panels"), "panel"); assert.equal(stem("painting"), "paint"); assert.equal(stem("running"), "run");
  assert.equal(stem("energy"), "energy"); assert.equal(stem("class"), "class"); assert.equal(stem("status"), "status");
});
test("terms drop stop words and fold possessives", () => {
  assert.deepEqual(terms("What did I say about Ghana's energy future?"), ["ghana", "energy", "future"]);
});
test("keyword search returns the recording and the matching segment with its timestamp", () => {
  const out = search(buildIndex(lib), "who maintains the solar panels");
  assert.equal(out.mode, "keyword only");
  assert.equal(out.results[0].id, "a");
  const seg = out.results[0].segments[0];
  assert.equal(seg.start, 8); assert.match(seg.text, /maintains the panels/);
  assert.ok(seg.matched.includes("maintains"));
});
test("a recording appears once even when several of its segments match", () => {
  const out = search(buildIndex(lib), "solar panels power");
  assert.equal(out.results.filter((r) => r.id === "a").length, 1);
  assert.ok(out.results[0].segments.length >= 2);
});
test("nothing matching means no results, not a best guess", () => {
  const idx = buildIndex(lib);
  for (const q of ["recipe for jollof rice", "", "   ", "the and of"]) assert.deepEqual(search(idx, q).results, [], q);
});
test("a weak partial match is not returned when most of the query is unmatched", () => {
  const out = search(buildIndex(lib), "chess openings strategy for the finance team");
  assert.deepEqual(out.results, []);
});
test("allowed filter limits results", () => {
  const out = search(buildIndex(lib), "launch", { allowed: new Set(["c"]) });
  assert.deepEqual(out.results, []);
});

// Meaning search with hand-made 3-d vectors: segment 0 of "a" and the tap segment point in different directions.
function withVectors() {
  const idx = buildIndex(lib);
  const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
  const rows = [unit([1, 0, 0]), unit([0.9, 0.1, 0]), unit([0.8, 0.2, 0.1]), unit([0, 1, 0]), unit([0, 0.9, 0.2]), unit([0, 0, 1])];
  attachEmbeddings(idx, Float32Array.from(rows.flat()), 3);
  return idx;
}
test("meaning search finds a recording that shares no words with the query", () => {
  const idx = withVectors();
  const out = search(idx, "zzzz", { queryVec: Float32Array.from([0, 0, 1]) });
  assert.equal(out.mode, "keyword + meaning");
  assert.equal(out.results[0].id, "c");
  assert.match(out.results[0].why, /close in meaning/i);
});
test("meaning search below the similarity cut-off returns nothing", () => {
  const idx = withVectors();
  const out = search(idx, "zzzz", { queryVec: Float32Array.from([0.5, 0.5, 0.5]).map((x) => x / Math.hypot(.5, .5, .5)), config: { ...CONFIG, minSim: 0.99 } });
  assert.deepEqual(out.results, []);
});
test("embedding file with the wrong size is rejected", () => {
  assert.throws(() => attachEmbeddings(buildIndex(lib), new Float32Array(5), 3), /expected/);
});

test("evaluation metrics", () => {
  const q = { id: "x", kind: "exact", split: "dev", q: "q", relevant: ["a", "b"], primary: "a" };
  const hit = scoreQuery(q, [{ id: "z" }, { id: "a" }, { id: "y" }]);
  assert.equal(hit.recall3, 0.5); assert.equal(hit.rr, 0.5); assert.equal(hit.ok, true); assert.equal(hit.primaryTop3, true);
  assert.equal(scoreQuery(q, [{ id: "z" }]).ok, false);
  const none = { id: "n", kind: "no-evidence", split: "test", q: "q", relevant: [] };
  assert.equal(scoreQuery(none, []).ok, true); assert.equal(scoreQuery(none, [{ id: "a" }]).ok, false);
  const s = summarise([hit, scoreQuery(none, [])]);
  assert.equal(s.queries, 2); assert.equal(s.abstainCorrect, 1);
  assert.equal(percentile([5, 1, 3, 2, 4], 50), 3); assert.equal(percentile([], 50), null);
});
