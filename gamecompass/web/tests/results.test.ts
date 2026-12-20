import { describe, it, expect } from "vitest";
import { findings, get, overlap, R } from "../lib/findings";
describe("case-study claims are derived from the results file", () => {
  it("every finding mentions numbers present in the results", () => {
    const f = Object.fromEntries(findings().map((x) => [x.id, x.text]));
    expect(f.returning).toContain(get("returning", "popularity").ndcg10.toFixed(3));
    expect(f.cold).toContain(get("item_cold", "content").recall10.toFixed(3));
  });
  it("the 'did not beat popularity' wording only appears when it is true", () => {
    const pop = get("returning", "popularity"), hyb = get("returning", "hybrid_tuned_mmr0.8");
    const beat = hyb.ndcg10 >= pop.ndcg10 && !overlap(hyb.ci_ndcg10, pop.ci_ndcg10);
    expect(/did not beat/.test(findings()[0].text)).toBe(!beat);
  });
  it("results contain aggregates only (no user identifiers or review text)", () => {
    const s = JSON.stringify(R); expect(s).not.toMatch(/username|steamid|"text"|user_id/i);
  });
  it("cohort sizes and intervals are sane", () => {
    for (const r of R.rows) { expect(r.users).toBeGreaterThan(0); expect(r.ci_ndcg10[0]).toBeLessThanOrEqual(r.ci_ndcg10[1]); expect(r.recall10).toBeGreaterThanOrEqual(0); }
  });
});
