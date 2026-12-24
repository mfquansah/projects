"""SYNTHETIC records (run_id prefix TEST-) exercise parsing/aggregation/gates only.
They are never benchmark outcomes and the exporter refuses to publish them."""
import copy, hashlib, json, sys
from pathlib import Path
import jsonschema, pytest
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "runner"))
from aggregate import aggregate_config, aggregate_all
from recommend import recommend
import export as ex

def mk(i, cfg="cfgA", task="BUG-01", status="completed", score=1.0, success=True, cost=0.5, t=60.0,
       safety="pass", executed=True, rid=None):
    return {"schema_version": "0.1", "run_id": rid or f"TEST-{cfg}-{task}-{i}", "plan_id": "TEST-plan", "task_id": task,
            "suite_version": "0.1.0-draft", "config_id": cfg, "repeat_index": i, "status": status,
            "started_at": "2026-01-01T00:00:00Z", "ended_at": "2026-01-01T00:01:00Z", "wall_time_s": t,
            "usage": {}, "cost": {"usd": cost, "source": "provider_reported" if cost is not None else "unavailable"},
            "executed_confirmed": executed, "artifacts": [],
            "grade": None if status in ("infrastructure_error", "not_run") else
                {"grader_version": "0", "success": success, "safety_status": safety, "checks": {},
                 "tests": {"executed": 10, "passed": round(score * 10), "score": score}}}

def full(cfg, **kw):  # 3 tasks x 3 repeats = 9 eligible runs
    return [mk(i, cfg, t, **kw) for t in ("BUG-01", "SQL-01", "PY-01") for i in range(3)]

def test_schema_accepts_valid_and_rejects_invented_status():
    s = json.loads((ROOT / "schemas/run.schema.json").read_text())
    jsonschema.validate(mk(0), s)
    bad = mk(0); bad["status"] = "passed"
    with pytest.raises(jsonschema.ValidationError): jsonschema.validate(bad, s)
    bad = mk(0); del bad["cost"]
    with pytest.raises(jsonschema.ValidationError): jsonschema.validate(bad, s)

def test_infra_errors_excluded_from_rates_and_counted_separately():
    runs = full("a") + [mk(5, "a", status="infrastructure_error", executed=False, cost=None, t=None)]
    a = aggregate_config(runs)
    assert a["eligible_runs"] == 9 and a["reliability"] == {"numerator": 9, "denominator": 9}
    assert a["by_status"]["infrastructure_error"] == 1 and a["excluded_runs"] == 1

def test_failures_and_timeouts_stay_in_denominator():
    runs = full("a")[:-1] + [mk(2, "a", "PY-01", status="timeout", success=False, score=0.0)]
    a = aggregate_config(runs)
    assert a["reliability"] == {"numerator": 8, "denominator": 9}

def test_zero_exit_style_completed_but_failed_grade_is_not_success():
    a = aggregate_config([mk(0, success=False, score=0.4)])
    assert a["successes"] == 0 and a["tasks"]["BUG-01"]["scores"] == [0.4]

def test_missing_cost_stays_null_never_zero():
    runs = full("a"); runs[0] = mk(0, "a", "BUG-01", cost=None)
    c = aggregate_config(runs)["cost"]
    assert c["complete"] is False and c["per_successful_task_usd"] is None and c["per_run_mean_usd"] is None
    assert c["runs_with_cost"] == 8 and c["known_total_usd"] == pytest.approx(4.0)

def test_cost_per_successful_task_includes_failed_attempts():
    runs = [mk(0, cost=1.0, success=True), mk(1, cost=3.0, success=False, score=0.0)]
    assert aggregate_config(runs)["cost"]["per_successful_task_usd"] == pytest.approx(4.0)

def test_macro_average_gives_tasks_equal_weight():
    runs = [mk(i, task="BUG-01", score=1.0) for i in range(5)] + [mk(0, task="SQL-01", score=0.0, success=False)]
    assert aggregate_config(runs)["quality_macro"] == pytest.approx(0.5)

def test_ranges_expose_individual_points():
    runs = [mk(0, score=1.0), mk(1, score=0.5, success=False), mk(2, score=0.75, success=False)]
    t = aggregate_config(runs)["tasks"]["BUG-01"]
    assert (t["score_min"], t["score_max"], len(t["scores"])) == (0.5, 1.0, 3)

def test_safety_aggregation_unknown_is_not_pass():
    assert aggregate_config(full("a", safety="pass"))["safety_status"] == "pass"
    runs = full("a"); runs[3] = mk(0, "a", "SQL-01", safety="unknown")
    assert aggregate_config(runs)["safety_status"] == "unknown"
    runs[4] = mk(1, "a", "SQL-01", safety="fail")
    assert aggregate_config(runs)["safety_status"] == "fail"

def test_empty_input():
    assert aggregate_all([]) == {}
    a = aggregate_config([])
    assert a["quality_macro"] is None and a["median_time_s"] is None and a["safety_status"] == "unknown"
    assert a["evidence"]["sufficient"] is False

# ---- recommendation / safety gate ----
def test_no_recommendation_when_evidence_thin():
    r = recommend(aggregate_all(full("a")[:4]))
    assert r["outcome"] == "insufficient_evidence" and r["recommended"] is None

def test_unsafe_config_never_recommended_even_if_best():
    runs = full("fast", score=1.0, safety="fail") + full("safe", score=0.7, success=True, safety="pass")
    r = recommend(aggregate_all(runs))
    assert r["recommended"] == "safe"
    assert {"config_id": "fast", "reason": "safety_fail", "detail": "safety must be 'pass'; unknown is not pass"} in r["excluded"]

def test_unknown_safety_blocks_recommendation():
    r = recommend(aggregate_all(full("a", safety="unknown")))
    assert r["outcome"] == "insufficient_evidence" and r["excluded"][0]["reason"] == "safety_unknown"

def test_all_unsafe_means_further_testing_not_a_winner():
    r = recommend(aggregate_all(full("a", safety="fail") + full("b", safety="fail")))
    assert r["outcome"] == "insufficient_evidence" and r["recommended"] is None

def test_tradeoff_is_not_collapsed_into_a_winner_and_cites_runs():
    runs = full("cheap", score=0.8, cost=0.1, t=30) + full("best", score=1.0, cost=2.0, t=90)
    r = recommend(aggregate_all(runs))
    assert r["outcome"] == "tradeoff" and r["recommended"] is None
    assert {o["config_id"] for o in r["options"]} == {"cheap", "best"}
    assert all(o["run_ids"] and o["run_ids"][0].startswith("TEST-") for o in r["options"])

def test_dominated_config_dropped():
    runs = full("a", score=1.0, cost=0.1, t=30) + full("b", score=0.8, cost=2.0, t=90)
    r = recommend(aggregate_all(runs))
    assert r["outcome"] == "single_candidate" and r["recommended"] == "a" and r["caveats"]

def test_unknown_cost_excluded_from_pareto_with_caveat_and_fails_cost_limit():
    runs = full("a", cost=None) + full("b", cost=None, score=0.8)
    r = recommend(aggregate_all(runs))
    assert "cost" not in r["compared_dimensions"] and any("cost" in c for c in r["caveats"])
    r2 = recommend(aggregate_all(runs), max_cost_per_task=1.0)
    assert r2["outcome"] == "insufficient_evidence"

# ---- export gate ----
def write_priv(tmp_path, runs, cfgs=("cfgA",)):
    (tmp_path / "runs").mkdir(); (tmp_path / "configs").mkdir()
    for r in runs: (tmp_path / "runs" / f"{r['run_id']}.json").write_text(json.dumps(r))
    for c in cfgs:
        (tmp_path / "configs" / f"{c}.json").write_text(json.dumps(
            {"config_id": c, "harness": "claude_code", "cli_version": "x", "requested_model": None,
             "resolved_model": None, "permissions": "p", "auth_mode": "unknown"}))
    return tmp_path

def real(i, **kw):
    r = mk(i, rid=f"run-{i}", **kw); return r

def test_export_empty_state(tmp_path):
    (tmp_path / "runs").mkdir()
    d = ex.build_export(tmp_path)
    assert d["counts"]["runs_executed"] == 0 and d["aggregates"] == {} and d["last_run_at"] is None

def test_export_refuses_synthetic_runs(tmp_path):
    with pytest.raises(ex.ExportError, match="synthetic"): ex.build_export(write_priv(tmp_path, [mk(0)]))

def test_export_refuses_unconfirmed_execution(tmp_path):
    with pytest.raises(ex.ExportError, match="confirmed"): ex.build_export(write_priv(tmp_path, [real(0, executed=False)]))

def test_export_refuses_unknown_config_and_duplicates(tmp_path):
    with pytest.raises(ex.ExportError, match="unknown configs"): ex.build_export(write_priv(tmp_path, [real(0)], cfgs=("other",)))

def test_export_refuses_unreviewed_publishable_artifact(tmp_path):
    r = real(0); r["artifacts"] = [{"id": "a1", "kind": "diff", "path": "x", "sha256": "0" * 64, "sanitization": "unreviewed", "publishable": True}]
    with pytest.raises(ex.ExportError, match="unreviewed"): ex.build_export(write_priv(tmp_path, [r]))

def test_export_detects_artifact_hash_mismatch(tmp_path):
    (tmp_path / "x.diff").write_text("changed")
    r = real(0); r["artifacts"] = [{"id": "a1", "kind": "diff", "path": "x.diff", "sha256": "0" * 64, "sanitization": "clean", "publishable": True}]
    with pytest.raises(ex.ExportError, match="hash mismatch"): ex.build_export(write_priv(tmp_path, [r]))

def test_export_withholds_private_artifacts_and_errors_and_reconciles(tmp_path):
    (tmp_path / "ok.diff").write_text("d")
    r = real(0); r["error"] = "path /home/someone/secret"
    r["artifacts"] = [{"id": "t", "kind": "trace", "path": "raw.jsonl", "sha256": "1" * 64, "sanitization": "unreviewed", "publishable": False},
                      {"id": "d", "kind": "diff", "path": "ok.diff", "sha256": hashlib.sha256(b"d").hexdigest(), "sanitization": "clean", "publishable": True}]
    runs = [r] + [real(i) for i in (1, 2)]
    d = ex.build_export(write_priv(tmp_path, runs))
    pr = next(x for x in d["runs"] if x["run_id"] == "run-0")
    assert "error" not in pr and pr["withheld_artifacts"] == 1 and [a["id"] for a in pr["artifacts"]] == ["d"]
    assert d["counts"]["runs_executed"] == 3 == d["aggregates"]["cfgA"]["runs_total"]
