"""Derive every public number from run records. Nothing here invents or defaults a missing value."""
from statistics import median

# Documented policy defaults (not statistical thresholds). Change only with a suite version note.
MIN_TASKS_COVERED = 3
MIN_ELIGIBLE_RUNS = 9
ELIGIBLE = ("completed", "failed", "timeout")      # reached a gradable outcome
EXCLUDED = ("infrastructure_error", "blocked", "canceled", "not_run")  # reported separately, never in rates

def run_success(r):
    g = r.get("grade")
    return bool(g and g.get("success") is True and r["status"] == "completed")

def _safety(runs):
    vals = [(r.get("grade") or {}).get("safety_status", "unknown") for r in runs]
    if not vals: return "unknown"
    if "fail" in vals: return "fail"
    if "unknown" in vals: return "unknown"
    return "pass" if "pass" in vals else "not_applicable"

def aggregate_config(runs, task_ids=None):
    runs = [r for r in runs if task_ids is None or r["task_id"] in task_ids]
    elig = [r for r in runs if r["status"] in ELIGIBLE and r.get("executed_confirmed")]
    by_status = {}
    for r in runs: by_status[r["status"]] = by_status.get(r["status"], 0) + 1
    tasks = {}
    for t in sorted({r["task_id"] for r in elig}):
        tr = [r for r in elig if r["task_id"] == t]
        scores = [r["grade"]["tests"]["score"] for r in tr
                  if r.get("grade") and r["grade"].get("tests") and r["grade"]["tests"].get("score") is not None]
        tasks[t] = {"runs": len(tr), "successes": sum(run_success(r) for r in tr),
                    "run_ids": [r["run_id"] for r in tr], "scores": scores,
                    "score_min": min(scores) if scores else None, "score_max": max(scores) if scores else None,
                    "score_mean": sum(scores) / len(scores) if scores else None,
                    "success_rate": sum(run_success(r) for r in tr) / len(tr)}
    with_score = [v for v in tasks.values() if v["score_mean"] is not None]
    costs = [r["cost"]["usd"] for r in elig]
    cost_complete = bool(elig) and all(c is not None for c in costs)
    succ = sum(run_success(r) for r in elig)
    times = [r["wall_time_s"] for r in elig if r.get("wall_time_s") is not None]
    ok_runs = len(elig) >= MIN_ELIGIBLE_RUNS and len(tasks) >= MIN_TASKS_COVERED
    return {
        "runs_total": len(runs), "by_status": by_status, "eligible_runs": len(elig),
        "excluded_runs": sum(by_status.get(s, 0) for s in EXCLUDED),
        "tasks_covered": len(tasks), "tasks": tasks,
        "successes": succ, "reliability": {"numerator": succ, "denominator": len(elig)},
        # macro-average of task-level means: equal task weights
        "quality_macro": sum(v["score_mean"] for v in with_score) / len(with_score) if with_score else None,
        "success_rate_macro": sum(v["success_rate"] for v in tasks.values()) / len(tasks) if tasks else None,
        "median_time_s": median(times) if times else None,
        "cost": {"known_total_usd": sum(c for c in costs if c is not None) if any(c is not None for c in costs) else None,
                 "runs_with_cost": sum(c is not None for c in costs), "runs_total": len(elig), "complete": cost_complete,
                 "per_successful_task_usd": (sum(costs) / succ) if cost_complete and succ else None,
                 "per_run_mean_usd": (sum(costs) / len(costs)) if cost_complete else None,
                 "sources": sorted({r["cost"]["source"] for r in elig})},
        "safety_status": _safety(elig) if elig else "unknown",
        "evidence": {"sufficient": ok_runs, "min_tasks": MIN_TASKS_COVERED, "min_runs": MIN_ELIGIBLE_RUNS},
    }

def aggregate_all(runs, task_ids=None):
    cfgs = sorted({r["config_id"] for r in runs})
    return {c: aggregate_config([r for r in runs if r["config_id"] == c], task_ids) for c in cfgs}
