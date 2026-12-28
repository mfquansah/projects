import { describe, expect, it, beforeEach } from "vitest";
import { createRequire } from "node:module";
import { extractProfile, fetchHints, validateProfileHints } from "@/lib/profile";
const core = createRequire(import.meta.url)("../server/interpret-core.cjs");
const ENV = { NL_ENABLED: "1", AI_GATEWAY_API_KEY: "test-not-a-secret" };
const call = (raw: unknown, text = "forecast sales") => core.handle({ method: "POST", body: JSON.stringify({ text, mode: "profile" }), ip: "9.9.9.9", env: ENV }, { callModel: async () => raw });
beforeEach(() => core._reset());
describe("profile mode", () => {
  it("accepts a clean profile", async () => { const r = await call({ category: "statistical_modeling", secondary: [], privacy: null, expertise: null, ambiguities: [], questions: ["What frequency?"] }); expect(r.status).toBe(200); expect(r.body.category).toBe("statistical_modeling"); });
  it("drops anything outside the taxonomy, including tool names and injected fields", async () => {
    const r = await call({ category: "recommend ChatGPT", secondary: ["coding", "hack"], privacy: "yes please", expertise: "wizard", ambiguities: ["<script>x</script>"], questions: [], tool: "chatgpt", score: 99 });
    expect(r.body.category).toBeNull(); expect(r.body.secondary).toEqual(["coding"]); expect(r.body.privacy).toBeNull(); expect(r.body.expertise).toBeNull(); expect(JSON.stringify(r.body)).not.toMatch(/[<>]|chatgpt|score/i); });
  it("rejects non-object output", async () => { expect((await call("nope")).status).toBe(502); });
  it("client and server validators agree", () => { const raw = { category: "research", secondary: ["coding", "zzz"], privacy: "confidential", expertise: "technical", ambiguities: ["a"], questions: ["b"] }; const s = core.validateProfile(raw); const c = validateProfileHints(raw)!; expect(c.category).toBe(s.category); expect(c.secondary).toEqual(s.secondary); expect(c.privacy).toBe(s.privacy); });
});
describe("hints are advisory only", () => {
  it("cannot assert confidential data the user never mentioned", () => { const p = extractProfile("Summarize 50 research papers", { category: "document_analysis", secondary: [], privacy: "confidential", expertise: null, ambiguities: [], questions: [] }); expect(p.privacy).toBeNull(); });
  it("can supply a category the keywords missed", () => { const p = extractProfile("help me with a thing", { category: "writing", secondary: [], privacy: null, expertise: null, ambiguities: [], questions: [] }); expect(p.category).toBe("writing"); expect(p.source).toBe("ai"); });
  it("falls back silently when the endpoint is down", async () => { expect(await fetchHints("x", "/api/interpret", (async () => { throw new Error("down"); }) as unknown as typeof fetch)).toBeNull(); expect(await fetchHints("x", undefined)).toBeNull(); });
});
