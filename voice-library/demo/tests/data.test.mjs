// Structural checks on the published data (skipped until public/data exists).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = process.env.DEMO_DATA || path.join(root, "public/data");
const file = path.join(dir, "library.json");
const lib = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;

test("library.json is consistent", { skip: !lib && "no library.json" }, () => {
  assert.ok(lib.fictional === true);
  assert.ok(lib.recordings.length >= 8 && lib.recordings.length <= 12, "8 to 12 recordings");
  const ids = new Set();
  for (const r of lib.recordings) {
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`); ids.add(r.id);
    assert.ok(r.title && r.summary && r.file && r.recordedAt, r.id);
    assert.ok(r.durationS > 5, `${r.id} duration`);
    let prevEnd = -1;
    for (const s of r.segments) {
      assert.ok(s.start >= prevEnd, `${r.id} segments overlap or are out of order`);
      assert.ok(s.end > s.start, `${r.id} empty segment`);
      assert.ok(s.end <= r.durationS + 0.01, `${r.id} segment ends after the audio`);
      prevEnd = s.end;
    }
  }
  for (const r of lib.recordings) for (const x of r.related) assert.ok(ids.has(x) && x !== r.id, `${r.id} related ${x}`);
  assert.ok(lib.recordings.some((r) => /^(New Recording|Untitled|Voice|Idea)/.test(r.file)), "has vague original filenames");
});

test("embeddings file matches the segment count", { skip: (!lib || !lib.embedding) && "no embeddings" }, () => {
  const n = lib.recordings.reduce((a, r) => a + r.segments.length, 0);
  assert.equal(lib.embedding.count, n);
  assert.equal(fs.statSync(path.join(dir, lib.embedding.file)).size, n * lib.embedding.dim * 4);
});

test("no real-looking personal data in the published data", { skip: !lib && "no library.json" }, () => {
  const text = fs.readFileSync(file, "utf8");
  assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.[\w.]+/, "email address");
  assert.doesNotMatch(text, /\+\d[\d\s().-]{8,}\d|\(\d{3}\)\s?\d{3}-\d{4}|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/, "phone-like number");
});
