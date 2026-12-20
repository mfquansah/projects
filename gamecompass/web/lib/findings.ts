import R from "./results.json";
export type Row = (typeof R.rows)[number];
export const rowsFor = (cohort: string) => R.rows.filter((r) => r.cohort === cohort);
export const get = (cohort: string, model: string) => R.rows.find((r) => r.cohort === cohort && r.model === model)!;
export const overlap = (a: number[], b: number[]) => a[0] <= b[1] && b[0] <= a[1];
export const f3 = (x: number) => x.toFixed(3);
export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
/** Claims shown on the page are computed from the results file, so they cannot drift from the numbers. */
export function findings(): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const pop = get("returning", "popularity"), hyb = get("returning", "hybrid_tuned_mmr0.8"), cf = get("returning", "collaborative");
  out.push({ id: "returning", text: hyb.ndcg10 >= pop.ndcg10 && !overlap(hyb.ci_ndcg10, pop.ci_ndcg10)
    ? `For returning users the tuned hybrid beat popularity (NDCG@10 ${f3(hyb.ndcg10)} vs ${f3(pop.ndcg10)}).`
    : `For returning users the tuned hybrid did not beat the popularity baseline: NDCG@10 ${f3(hyb.ndcg10)} vs ${f3(pop.ndcg10)}${overlap(hyb.ci_ndcg10, pop.ci_ndcg10) ? ", with overlapping 95% intervals" : ""}. Item-item CF alone scored ${f3(cf.ndcg10)}.` });
  const sp = get("sparse", "popularity"), sh = get("sparse", "hybrid_tuned_mmr0.8"), sc = get("sparse", "collaborative");
  out.push({ id: "sparse", text: `With one to four prior positives, CF (${f3(sc.ndcg10)}) and the hybrid (${f3(sh.ndcg10)}) were ${overlap(sh.ci_ndcg10, sp.ci_ndcg10) ? "statistically indistinguishable from" : sh.ndcg10 > sp.ndcg10 ? "above" : "below"} popularity (${f3(sp.ndcg10)}) on NDCG@10.` });
  const cc = get("item_cold", "content"), cp = get("item_cold", "popularity");
  out.push({ id: "cold", text: `For items with five or fewer training users, only content retrieval found any (recall@10 ${f3(cc.recall10)}); popularity and collaborative scored ${f3(cp.recall10)} by construction.` });
  out.push({ id: "coverage", text: `Popularity recommended ${pct(pop.coverage10)} of the eligible catalog to the evaluated users; content reached ${pct(get("returning", "content").coverage10)}.` });
  const nw = get("new", "popularity");
  out.push({ id: "new", text: `Users with no prior history can only be served by the popularity fallback today: recall@10 ${f3(nw.recall10)}. Personalization has nothing to learn from yet, so onboarding preferences matter, and they are not evaluated offline.` });
  return out;
}
export { R };
