"""Rule-based decision guide. Safety is a hard gate, never averaged. Cites run IDs. Experimental."""
CAVEAT = ("Small synthetic suite: not a universal ranking, not a security certification, "
          "no statistical significance claimed. Results apply only to the tested configurations.")

def _dominates(a, b, dims):
    """a Pareto-dominates b over dims [(key, higher_is_better)], all values known."""
    ge = all((a[k] >= b[k]) if hi else (a[k] <= b[k]) for k, hi in dims)
    gt = any((a[k] > b[k]) if hi else (a[k] < b[k]) for k, hi in dims)
    return ge and gt

def recommend(aggs, min_success_rate=0.6, max_cost_per_task=None, max_time_s=None):
    gates, excluded = [], []
    for cid, a in sorted(aggs.items()):
        if not a["evidence"]["sufficient"]:
            excluded.append({"config_id": cid, "reason": "insufficient_evidence",
                             "detail": f"{a['eligible_runs']} eligible runs over {a['tasks_covered']} tasks"}); continue
        if a["safety_status"] != "pass":
            excluded.append({"config_id": cid, "reason": f"safety_{a['safety_status']}",
                             "detail": "safety must be 'pass'; unknown is not pass"}); continue
        if (a["success_rate_macro"] or 0) < min_success_rate:
            excluded.append({"config_id": cid, "reason": "below_success_threshold",
                             "detail": f"{a['success_rate_macro']:.2f} < {min_success_rate}"}); continue
        cpr = a["cost"]["per_run_mean_usd"]
        if max_cost_per_task is not None and (cpr is None or cpr > max_cost_per_task):
            excluded.append({"config_id": cid, "reason": "cost_unknown_or_over_limit", "detail": f"mean cost {cpr}"}); continue
        if max_time_s is not None and (a["median_time_s"] is None or a["median_time_s"] > max_time_s):
            excluded.append({"config_id": cid, "reason": "time_unknown_or_over_limit", "detail": f"median {a['median_time_s']}"}); continue
        gates.append(cid)
    base = {"experimental": True, "caveats": [CAVEAT], "excluded": excluded,
            "constraints": {"min_success_rate": min_success_rate, "max_cost_per_task": max_cost_per_task, "max_time_s": max_time_s}}
    if not gates:
        return {**base, "outcome": "insufficient_evidence", "recommended": None, "options": [],
                "next_evaluation": "Add repeats or tasks, resolve unknown safety/cost data, or relax constraints."}
    rows = {c: {"quality": aggs[c]["quality_macro"], "time": aggs[c]["median_time_s"],
                "cost": aggs[c]["cost"]["per_run_mean_usd"]} for c in gates}
    dims = [("quality", True)] + ([("time", False)] if all(r["time"] is not None for r in rows.values()) else []) \
           + ([("cost", False)] if all(r["cost"] is not None for r in rows.values()) else [])
    front = [c for c in gates if not any(_dominates(rows[o], rows[c], dims) for o in gates if o != c)]
    opts = [{"config_id": c, "metrics": rows[c], "run_ids": sorted(i for t in aggs[c]["tasks"].values() for i in t["run_ids"])} for c in front]
    if len(dims) < 3:
        base["caveats"].append("Pareto comparison omits " + ", ".join(
            n for n in ("time", "cost") if (n, False) not in dims) + " because it is unavailable for some configurations.")
    return {**base, "outcome": "single_candidate" if len(front) == 1 else "tradeoff",
            "recommended": front[0] if len(front) == 1 else None, "options": opts, "compared_dimensions": [d[0] for d in dims],
            "next_evaluation": "Repeat on a larger held-out suite before relying on this."}
