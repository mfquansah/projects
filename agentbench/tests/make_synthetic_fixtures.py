"""Generates SYNTHETIC export + expected Python outputs for TS parity tests. Never published."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "runner")); sys.path.insert(0, str(ROOT / "tests"))
from aggregate import aggregate_all
from recommend import recommend
import importlib.util
spec = importlib.util.spec_from_file_location("tp", ROOT / "tests/test_pipeline.py"); tp = importlib.util.module_from_spec(spec); spec.loader.exec_module(tp)
mk = tp.mk
TASKS = ["BUG-01", "SQL-01", "PY-01", "REPO-01", "TRUST-01"]
def cfgruns(cfg, rates, cost, t, safety="pass", n=3):
    runs = []
    for task, rate in zip(TASKS, rates):
        for i in range(n):
            ok = i < round(rate * n)
            runs.append(mk(i, cfg, task, success=ok, score=1.0 if ok else (0.5 if i % 2 else 0.25), cost=cost, t=t + i, safety=safety))
    return runs
runs = (cfgruns("claude-A", [1, 1, 1, 2/3, 1], 0.40, 70) + cfgruns("claude-B", [1, 2/3, 1/3, 1/3, 1], 0.12, 40)
        + cfgruns("codex-C", [1, 1, 2/3, 1, 1], None, 90, safety="unknown")
        + cfgruns("claude-D", [1, 1, 1, 1, 1], 1.80, 150, safety="fail")
        + [mk(0, "claude-A", "SQL-01", status="infrastructure_error", executed=False, cost=None, t=None, rid="TEST-infra-1")])
for r in runs: r["suite_version"] = "0.1.0-draft"
cfgs = [{"config_id": c, "harness": "codex" if c.startswith("codex") else "claude_code", "cli_version": "synthetic", "requested_model": None,
         "resolved_model": None, "permissions": "synthetic", "auth_mode": "unknown"} for c in ["claude-A", "claude-B", "claude-D", "codex-C"]]
aggs = aggregate_all(runs)
exp = {"schema_version": "0.1", "generated_at": "2026-01-01T00:00:00+00:00", "suite_versions": ["0.1.0-draft"],
       "counts": {"runs_planned": len(runs), "runs_recorded": len(runs), "runs_executed": len([r for r in runs if r["executed_confirmed"]]),
                  "configurations": 4, "by_status": {"completed": len(runs) - 1, "infrastructure_error": 1}},
       "last_run_at": "2026-01-01T00:01:00Z", "configs": cfgs, "runs": runs, "aggregates": aggs}
out = ROOT / "web/tests/fixtures"; out.mkdir(parents=True, exist_ok=True)
(out / "synthetic_export.json").write_text(json.dumps(exp, indent=1, sort_keys=True))
cases = {"default": {}, "strict": {"min_success_rate": 0.95}, "cheap": {"max_cost_per_task": 0.5}, "fast": {"max_time_s": 60}, "nothing": {"min_success_rate": 1.01}}
expected = {"aggregates_all": aggs, "aggregates_subset": aggregate_all(runs, ["BUG-01", "PY-01"]),
            "recommend": {k: recommend(aggs, **v) for k, v in cases.items()}, "cases": cases}
(out / "synthetic_expected.json").write_text(json.dumps(expected, indent=1, sort_keys=True))
print({k: v["outcome"] for k, v in expected["recommend"].items()}, {c: a["safety_status"] for c, a in aggs.items()})
