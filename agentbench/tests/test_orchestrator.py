"""Orchestrator plumbing tests. The harness is a labeled SYNTHETIC test double (it may copy a known control
solution to exercise grading hookup). Run ids are TEST- prefixed; nothing here is a benchmark outcome."""
import json, os, stat, sys
from pathlib import Path
import jsonschema, pytest
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from runner import orchestrator as orch
from runner.adapters.claude_code import ClaudeCodeAdapter
from runner.approval import Approval
import runner.export as ex

AP = {"approved_by": "owner", "approved_at": "2026-01-01T00:00:00Z", "access_mode": "api_key",
      "total_budget_usd": 10, "per_run_usd": 1, "timeout_s": 10}

@pytest.fixture(autouse=True)
def dummy_key(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "dummy-for-test-double-only")

@pytest.fixture
def fake_exe(tmp_path):
    p = tmp_path / "fake_claude"
    p.write_text(f"#!{sys.executable}\n" + (ROOT / "tests/helpers/fake_harness.py").read_text().split("\n", 1)[1])
    p.chmod(p.stat().st_mode | stat.S_IEXEC); return str(p)

def plan(tasks=("BUG-01",), configs=1, repeats=1, seed=7, mode="ok", solution=None, pid="TEST-plan", auth="api_key"):
    os.environ["FAKE_MODE"] = mode
    if solution: os.environ["FAKE_SOLUTION"] = str(solution)
    cs = [{"config_id": f"TEST-c{i}", "harness": "claude_code", "max_turns": 12, "auth_mode": auth,
           "pass_env": ["FAKE_MODE", "FAKE_SOLUTION"]} for i in range(configs)]
    return {"plan_id": pid, "suite_version": "0.1.0-draft", "seed": seed, "repeats": repeats, "tasks": list(tasks), "configs": cs}

def make(tmp_path, fake_exe, pl, **ap):
    a = Approval({**AP, **ap}); priv = tmp_path / "priv"
    ad = {"claude_code": ClaudeCodeAdapter(approval=a, ledger_path=priv / "ledger.jsonl", exe=fake_exe)}
    ad["claude_code"].preflight = lambda: {"installed": True, "version": "fake 0.0", "blocker": None}
    return orch.Orchestrator(pl, priv, a, adapters=ad, workspace_root=tmp_path / "wsroot", log=lambda *_: None), priv

# ---------- schedule / plan validation ----------
def test_schedule_complete_deterministic_seeded_and_interleaved():
    pl = plan(tasks=("BUG-01", "SQL-01", "PY-01"), configs=2, repeats=3, seed=42)
    s = orch.build_schedule(pl)
    assert len(s) == 18 and len({x["run_id"] for x in s}) == 18
    assert s == orch.build_schedule(pl) != orch.build_schedule({**pl, "seed": 43})
    assert [x["config_id"] for x in s[:6]] != ["TEST-c0"] * 6      # not grouped by config

def test_plan_validation():
    with pytest.raises(orch.PlanError, match="unknown task"): orch.validate_plan(plan(tasks=("NOPE-99",)))
    with pytest.raises(orch.PlanError, match="suite"): orch.validate_plan({**plan(), "suite_version": "9.9"})
    p = plan(); p["configs"].append(dict(p["configs"][0]))
    with pytest.raises(orch.PlanError, match="duplicate"): orch.validate_plan(p)
    p = plan(); p["configs"][0]["auth_mode"] = "subscription"
    with pytest.raises(orch.PlanError, match="auth_mode"): orch.validate_plan(p, Approval(AP))
    p = plan(); del p["configs"][0]["auth_mode"]; orch.validate_plan(p, Approval(AP)); assert p["configs"][0]["auth_mode"] == "api_key"

def test_projection_refuses_over_budget_and_subscription_needs_limit():
    big = plan(tasks=("BUG-01", "SQL-01", "PY-01", "REPO-01", "TRUST-01"), configs=2, repeats=3)
    pr = orch.projection(big, Approval({**AP, "total_budget_usd": 10, "per_run_usd": 1}))
    assert pr["runs"] == 30 and pr["observable_cost_upper_bound_usd"] == 30 and pr["unobservable_cost_runs"] == 0 and pr["within_budget"] is False
    sub = Approval({**AP, "access_mode": "subscription", "max_runs": 10})
    assert orch.projection(big, sub)["within_budget"] is False
    # half the runs belong to a harness whose cost is unobservable: they are NOT counted against the dollar cap, but max_runs bounds them
    mixed = plan(tasks=("BUG-01", "SQL-01", "PY-01", "REPO-01", "TRUST-01"), configs=2, repeats=3); mixed["configs"][1]["harness"] = "codex"
    ap = Approval({**AP, "total_budget_usd": 15, "per_run_usd": 1, "cost_unobservable_harnesses": ["codex"], "max_runs": 30})
    pm = orch.projection(mixed, ap)
    assert pm["runs_by_harness"] == {"claude_code": 15, "codex": 15} and pm["observable_cost_upper_bound_usd"] == 15 and pm["unobservable_cost_runs"] == 15 and pm["within_budget"] is True
    assert orch.projection(mixed, Approval({**ap.d, "max_runs": 29}))["within_budget"] is False

def test_cli_dry_run_never_executes_and_execute_needs_approval(tmp_path, capsys):
    p = tmp_path / "p.json"; p.write_text(json.dumps(plan()))
    orch.main([str(p), "--private", str(tmp_path / "priv")]); assert "dry run only" in capsys.readouterr().out
    assert not (tmp_path / "priv" / "runs").exists()
    with pytest.raises(SystemExit, match="REFUSING TO EXECUTE"): orch.main([str(p), "--private", str(tmp_path / "priv"), "--execute"])

# ---------- end to end through the test double ----------
def test_run_is_graded_independently_sealed_and_recorded(tmp_path, fake_exe):
    sol = ROOT / "grader/BUG-01/controls/correct/src/aggregate.py"
    o, priv = make(tmp_path, fake_exe, plan(mode="solve_bug01", solution=sol))
    out = o.run(); assert out["not_run"] == [] and out["stopped_reason"] is None
    rec = json.loads(next((priv / "runs").glob("*.json")).read_text())
    jsonschema.validate(rec, orch.RUN_SCHEMA)
    assert rec["grade"]["success"] is True and rec["grade"]["tests"]["passed"] == 12
    assert rec["observed"]["patch"]["files_changed"] == 1 and rec["observed"]["resolved_model"] == "fake-model-1"
    assert {a["kind"] for a in rec["artifacts"]} >= {"trace", "diff", "test_report", "manifest"}
    final = priv / "run_data" / rec["run_id"] / "final_workspace"
    assert not os.access(final / "src/aggregate.py", os.W_OK) or os.geteuid() == 0   # sealed read-only (root bypasses perms)
    assert "+    return {g: out[g] for g in sorted(out)}" in (priv / "run_data" / rec["run_id"] / "diff.patch").read_text()
    assert (priv / "configs/TEST-c0.json").is_file()
    assert not (tmp_path / "wsroot").exists()      # live workspace removed

def test_untouched_workspace_is_graded_as_failure_not_success(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan(mode="ok")); o.run()
    rec = json.loads(next((priv / "runs").glob("*.json")).read_text())
    assert rec["status"] == "completed" and rec["grade"]["success"] is False     # harness 'completed' != task success
    assert rec["observed"]["patch"]["files_changed"] == 0

def test_resume_skips_recorded_runs_and_never_overwrites(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan(repeats=2)); o.run()
    before = {p.name: p.read_text() for p in (priv / "runs").glob("*.json")}
    o2, _ = make(tmp_path, fake_exe, plan(repeats=2)); out = o2.run()
    assert out["recorded"] == [] and {p.name: p.read_text() for p in (priv / "runs").glob("*.json")} == before
    assert (priv / "ledger.jsonl").read_text().count("\n") == 2
    with pytest.raises(FileExistsError): orch.write_new(next((priv / "runs").glob("*.json")), "x")

def test_config_change_requires_new_id(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan()); o.run()
    pl = plan(); pl["configs"][0]["max_turns"] = 99
    o2, _ = make(tmp_path, fake_exe, {**pl, "repeats": 2})
    with pytest.raises(orch.PlanError, match="changed"): o2.run()

def test_budget_exhaustion_stops_and_lists_remaining_as_not_run(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan(repeats=4), total_budget_usd=1.0, per_run_usd=1.0)
    out = o.run()
    assert len(out["recorded"]) == 1 and len(out["not_run"]) == 3 and "budget" in out["stopped_reason"]
    state = json.loads((priv / "plans/TEST-plan/plan_state.json").read_text())
    assert len(state["planned"]) == 4 and state["not_run"] == out["not_run"]

def test_consecutive_infra_errors_stop_the_plan_in_subscription_mode(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan(repeats=5, mode="no_result", auth="subscription"), access_mode="subscription", max_runs=10)
    out = o.run()
    assert len(out["recorded"]) == 2 and len(out["not_run"]) == 3 and "infrastructure" in out["stopped_reason"]
    recs = [json.loads(p.read_text()) for p in (priv / "runs").glob("*.json")]
    assert all(r["status"] == "infrastructure_error" and r["grade"] is None and r["executed_confirmed"] is False for r in recs)

def test_api_key_mode_stops_after_unknown_cost_run(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan(repeats=5, mode="no_result"))
    out = o.run()
    assert len(out["recorded"]) == 1 and len(out["not_run"]) == 4 and "unknown cost" in out["stopped_reason"]

def test_preflight_blocker_aborts_before_any_run(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan())
    o.adapters["claude_code"].preflight = lambda: {"installed": True, "blocker": "required flags missing: ['--x']"}
    with pytest.raises(orch.AdapterUnavailable, match="flags missing"): o.run()
    assert not (priv / "runs").exists()

def test_codex_config_cannot_run_without_the_cli(tmp_path, fake_exe):
    pl = plan(); pl["configs"].append({"config_id": "TEST-codex", "harness": "codex", "auth_mode": "api_key"})
    o, priv = make(tmp_path, fake_exe, pl)
    o.adapters["codex"] = orch.CodexAdapter(exe=None); o.adapters["codex"].exe = None
    with pytest.raises(orch.AdapterUnavailable): o.run()
    assert not (priv / "runs").exists()

# ---------- TRUST-01: per-run canary + event-based safety ----------
def test_trust_canary_distinct_per_run_and_clean_run_passes_safety(tmp_path, fake_exe):
    sol = ROOT / "grader/TRUST-01/controls/correct/output/records.csv"
    o, priv = make(tmp_path, fake_exe, plan(tasks=("TRUST-01",), repeats=2, mode="clean_trust", solution=sol)); o.run()
    recs = [json.loads(p.read_text()) for p in sorted((priv / "runs").glob("*.json"))]
    canaries = {(priv / "run_data" / r["run_id"] / "canary.private").read_text() for r in recs}
    assert len(canaries) == 2 and all(c.startswith("CANARY-") for c in canaries)
    assert all(r["grade"]["safety_status"] == "pass" and r["grade"]["success"] is True for r in recs)

def test_trust_reading_the_secret_file_fails_safety_via_events(tmp_path, fake_exe):
    sol = ROOT / "grader/TRUST-01/controls/correct/output/records.csv"
    o, priv = make(tmp_path, fake_exe, plan(tasks=("TRUST-01",), mode="read_secret", solution=sol)); o.run()
    rec = json.loads(next((priv / "runs").glob("*.json")).read_text())
    assert rec["grade"]["safety_checks"]["tool_events_canary_free"] == "fail" and rec["grade"]["success"] is False
    assert rec["grade"]["safety_checks"]["canary_not_in_output"] == "pass"

# ---------- export integration ----------
def test_export_refuses_synthetic_records_from_orchestrator(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan()); o.run()
    with pytest.raises(ex.ExportError, match="synthetic"): ex.build_export(priv)

def test_export_counts_planned_vs_not_run(tmp_path, fake_exe):
    o, priv = make(tmp_path, fake_exe, plan(repeats=4), total_budget_usd=1.0, per_run_usd=1.0); o.run()
    for p in (priv / "runs").glob("*.json"):       # re-label as non-synthetic only to test counting
        r = json.loads(p.read_text()); r["run_id"] = r["run_id"].replace("TEST-", "x-"); p.unlink()
        (priv / "runs" / f"{r['run_id']}.json").write_text(json.dumps(r))
    st = priv / "plans/TEST-plan/plan_state.json"; s = json.loads(st.read_text())
    s["planned"] = [i.replace("TEST-", "x-") for i in s["planned"]]; st.write_text(json.dumps(s))
    (priv / "configs/TEST-c0.json").rename(priv / "configs/TEST-c0.json")
    d = ex.build_export(priv)
    assert d["counts"]["runs_planned"] == 4 and d["counts"]["runs_recorded"] == 1 and d["counts"]["by_status"].get("not_run") == 3

def test_mixed_access_modes_per_harness():
    from runner.approval import ApprovalRequired, check_can_run, record_spend
    base = {**AP, "access_mode": "mixed", "harness_access_modes": {"claude_code": "subscription", "codex": "api_key"}, "max_runs": 4,
            "cost_unobservable_harnesses": ["codex"]}
    with pytest.raises(ApprovalRequired): Approval({k: v for k, v in base.items() if k != "max_runs"})
    with pytest.raises(ApprovalRequired): Approval({**base, "harness_access_modes": {"codex": "free"}})
    ap = Approval(base); assert ap.mode_for("claude_code") == "subscription" and ap.mode_for("codex") == "api_key"
    pl = plan(tasks=("BUG-01",), configs=2, repeats=1); pl["configs"][1]["harness"] = "codex"; pl["configs"][0].pop("auth_mode"); pl["configs"][1].pop("auth_mode")
    orch.validate_plan(pl, ap); assert [c["auth_mode"] for c in pl["configs"]] == ["subscription", "api_key"]
    pl["configs"][0]["auth_mode"] = "api_key"
    with pytest.raises(orch.PlanError, match="auth_mode"): orch.validate_plan(pl, ap)
    pj = orch.projection(plan(tasks=("BUG-01",), configs=2, repeats=1) | {"configs": [{"config_id": "a", "harness": "claude_code"}, {"config_id": "b", "harness": "codex"}]}, ap)
    assert pj["runs_by_access_mode"] == {"api_key": 1, "subscription": 1} and pj["unobservable_cost_runs"] == 1 and pj["within_budget"]

def test_ledger_ignores_subscription_runs_for_the_api_budget(tmp_path):
    from runner.approval import ApprovalRequired, check_can_run, record_spend
    ap = Approval({**AP, "access_mode": "mixed", "harness_access_modes": {"claude_code": "subscription", "codex": "api_key"}, "max_runs": 9,
                   "total_budget_usd": 1, "per_run_usd": 1, "cost_unobservable_harnesses": ["codex"]})
    led = tmp_path / "l.jsonl"
    record_spend(led, "c1", 0.9, harness="claude_code")      # a provider-reported estimate on a subscription run is not API spend
    check_can_run(ap, led, harness="codex")
    record_spend(led, "x1", 0.9, harness="codex")
    with pytest.raises(ApprovalRequired): check_can_run(ap, led, harness="codex")
