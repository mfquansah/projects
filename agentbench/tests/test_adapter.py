"""Adapter plumbing tests. The 'harness' here is a labeled SYNTHETIC test double; its records use TEST- run ids
and are never benchmark outcomes (the exporter refuses them). No model is called anywhere in this file."""
import json, os, shutil, stat, sys, time
from pathlib import Path
import jsonschema, pytest
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from runner.adapters.claude_code import ClaudeCodeAdapter, FORBIDDEN_FLAGS, PROMPT
from runner.adapters.codex import CodexAdapter
from runner.adapters.base import AdapterUnavailable
from runner.approval import Approval, ApprovalRequired, load_approval, check_can_run, record_spend
from runner.proc import run_bounded

SCHEMA = json.loads((ROOT / "schemas/run.schema.json").read_text())
OK_APPROVAL = {"approved_by": "owner", "approved_at": "2026-01-01T00:00:00Z", "access_mode": "api_key",
               "total_budget_usd": 10, "per_run_usd": 1, "timeout_s": 5}

@pytest.fixture
def fake_exe(tmp_path):
    p = tmp_path / "fake_claude"
    p.write_text(f"#!{sys.executable}\n" + (ROOT / "tests/helpers/fake_harness.py").read_text().split("\n", 1)[1])
    p.chmod(p.stat().st_mode | stat.S_IEXEC); return str(p)

def task(tmp_path, n=0, timeout_s=5):
    ws = tmp_path / "ws"; ws.mkdir(exist_ok=True); (ws / "TASK.md").write_text("x")
    return {"run_id": f"TEST-r{n}", "plan_id": "TEST-plan", "task_id": "BUG-01", "suite_version": "0.1.0-draft",
            "repeat_index": n, "workspace": str(ws), "timeout_s": timeout_s}

def cfg(mode="ok", **kw):
    os.environ["FAKE_MODE"] = mode
    return {"config_id": "TEST-cfg", "auth_mode": "subscription", "pass_env": ["FAKE_MODE", "CHILD_PIDFILE"], **kw}

def adapter(fake_exe, tmp_path, **kw):
    return ClaudeCodeAdapter(approval=Approval({**OK_APPROVAL, **kw}), ledger_path=tmp_path / "ledger.jsonl", exe=fake_exe)

# ---------- command construction ----------
def test_argv_is_safe_and_complete():
    a = ClaudeCodeAdapter(exe="/x/claude")
    argv = a.build_argv({"requested_model": "m1", "effort": "low"}, PROMPT, "sid", 1.0)
    assert argv[0] == "/x/claude" and argv[-1] == PROMPT and argv.count(PROMPT) == 1
    assert not FORBIDDEN_FLAGS & set(argv) and "bypassPermissions" not in argv and "--max-turns" not in argv
    assert argv[argv.index("--permission-mode") + 1] == "dontAsk" and argv[argv.index("--permission-prompts") + 1] == "none"
    assert "--safe-mode" in argv and "--strict-mcp-config" in argv and "--no-session-persistence" in argv
    assert argv[argv.index("--max-budget-usd") + 1] == "1.00" and argv[argv.index("--model") + 1] == "m1"
    assert "WebFetch" in argv and "WebSearch" in argv
    assert all(isinstance(x, str) for x in argv)

def test_bare_isolation_option():
    argv = ClaudeCodeAdapter(exe="c").build_argv({"isolation": "bare"}, PROMPT, "s", 1)
    assert "--bare" in argv and "--safe-mode" not in argv

def test_env_is_an_allowlist(tmp_path, monkeypatch):
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "nope"); monkeypatch.setenv("GITHUB_TOKEN", "nope")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "k")
    a = ClaudeCodeAdapter(exe="c")
    sub = a.build_env({"auth_mode": "subscription"}, tmp_path)
    assert "AWS_SECRET_ACCESS_KEY" not in sub and "GITHUB_TOKEN" not in sub and "ANTHROPIC_API_KEY" not in sub
    api = a.build_env({"auth_mode": "api_key"}, tmp_path)
    assert api["ANTHROPIC_API_KEY"] == "k" and api["HOME"].startswith(str(tmp_path))
    monkeypatch.delenv("ANTHROPIC_API_KEY")
    with pytest.raises(AdapterUnavailable): a.build_env({"auth_mode": "api_key"}, tmp_path)

def test_real_cli_preflight_is_free_and_reports_no_max_turns_flag():
    if not shutil.which("claude"): pytest.skip("claude not installed")
    p = ClaudeCodeAdapter().preflight()
    assert p["installed"] and p["missing_flags"] == [] and p["has_max_turns_flag"] is False

def test_codex_never_runs_or_substitutes(tmp_path):
    with pytest.raises(AdapterUnavailable): CodexAdapter().execute({}, {}, tmp_path)

# ---------- approval gate ----------
def test_no_execution_without_approval(tmp_path, fake_exe):
    with pytest.raises(AdapterUnavailable, match="approval"):
        ClaudeCodeAdapter(approval=None, exe=fake_exe).execute(cfg(), task(tmp_path), tmp_path / "run")

def test_missing_approval_file_and_bad_values(tmp_path):
    with pytest.raises(ApprovalRequired): load_approval(tmp_path / "APPROVAL.json")
    for bad in [{**OK_APPROVAL, "per_run_usd": 20}, {**OK_APPROVAL, "access_mode": "free"}, {**OK_APPROVAL, "timeout_s": 5000},
                {**OK_APPROVAL, "access_mode": "subscription"}]:
        with pytest.raises(ApprovalRequired): Approval(bad)

def test_budget_ledger_blocks_overspend_and_unknown_cost(tmp_path):
    a = Approval({**OK_APPROVAL, "total_budget_usd": 2, "per_run_usd": 1}); led = tmp_path / "l.jsonl"
    check_can_run(a, led)
    record_spend(led, "r1", 0.6); check_can_run(a, led)
    record_spend(led, "r2", 0.6)
    with pytest.raises(ApprovalRequired, match="budget"): check_can_run(a, led)
    led2 = tmp_path / "l2.jsonl"; record_spend(led2, "r1", None)
    with pytest.raises(ApprovalRequired, match="unknown cost"): check_can_run(a, led2)

def test_subscription_max_runs_enforced(tmp_path):
    a = Approval({**OK_APPROVAL, "access_mode": "subscription", "max_runs": 1}); led = tmp_path / "l.jsonl"
    record_spend(led, "r1", None)
    with pytest.raises(ApprovalRequired, match="max_runs"): check_can_run(a, led)

# ---------- execution plumbing via labeled test double ----------
def test_ok_run_produces_valid_record_without_reasoning_or_prose(fake_exe, tmp_path):
    rec = adapter(fake_exe, tmp_path).execute(cfg("ok"), task(tmp_path), tmp_path / "run")
    jsonschema.validate(rec, SCHEMA)
    assert rec["status"] == "completed" and rec["executed_confirmed"] is True and rec["grade"] is None
    assert rec["cost"] == {"usd": 0.01, "source": "provider_reported", "price_table_at": None}
    assert rec["usage"]["cache_read_tokens"] == 3 and rec["usage"]["reasoning_tokens"] is None
    tr = (tmp_path / "run/normalized_trace.json").read_text()
    assert "SECRET REASONING" not in tr and "all tests pass" not in tr and '"Read"' in tr
    assert json.loads(tr)["resolved_model"] == "fake-model-1"
    assert all(not a["publishable"] and a["sanitization"] == "unreviewed" for a in rec["artifacts"])
    assert (tmp_path / "ledger.jsonl").read_text().count("TEST-r0") == 1

def test_harness_error_event_is_failed_not_success(fake_exe, tmp_path):
    rec = adapter(fake_exe, tmp_path).execute(cfg("budget_error"), task(tmp_path), tmp_path / "run")
    assert rec["status"] == "failed" and rec["terminal_event"] == "error_max_budget_usd" and rec["exit_code"] == 1

def test_launch_failure_is_infrastructure_error_not_confirmed(fake_exe, tmp_path):
    rec = adapter(fake_exe, tmp_path).execute(cfg("no_result"), task(tmp_path), tmp_path / "run")
    jsonschema.validate(rec, SCHEMA)
    assert rec["status"] == "infrastructure_error" and rec["executed_confirmed"] is False
    assert rec["cost"]["usd"] is None and rec["cost"]["source"] == "unavailable"

def test_missing_usage_stays_null(fake_exe, tmp_path):
    rec = adapter(fake_exe, tmp_path).execute(cfg("no_usage"), task(tmp_path), tmp_path / "run")
    assert rec["usage"]["input_tokens"] is None and rec["usage"]["source"] is None and rec["cost"]["usd"] is None

def alive(pid):
    try: return Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()[0] != "Z"
    except FileNotFoundError: return False

def test_timeout_kills_whole_process_group(fake_exe, tmp_path, monkeypatch):
    pidfile = tmp_path / "pid"; monkeypatch.setenv("CHILD_PIDFILE", str(pidfile))
    t0 = time.monotonic()
    rec = adapter(fake_exe, tmp_path, timeout_s=1).execute(cfg("hang"), task(tmp_path, timeout_s=1), tmp_path / "run")
    assert rec["status"] == "timeout" and rec["terminal_event"] == "wall_clock_timeout" and time.monotonic() - t0 < 15
    parent, child = pidfile.read_text().split()
    assert not alive(parent) and not alive(child)  # the grandchild must die with the group

def test_external_turn_cap(fake_exe, tmp_path):
    rec = adapter(fake_exe, tmp_path, timeout_s=20).execute(cfg("many_turns", max_turns=3), task(tmp_path, timeout_s=20), tmp_path / "run")
    assert rec["status"] == "failed" and rec["terminal_event"] == "external_turn_cap_exceeded"
    assert json.loads((tmp_path / "run/normalized_trace.json").read_text())["assistant_turns"] <= 6

def test_large_stderr_does_not_deadlock_and_is_bounded(tmp_path):
    exe = tmp_path / "e.py"; exe.write_text("import sys\nsys.stderr.write('x'*5000000)\nprint('{}')\n")
    r = run_bounded([sys.executable, str(exe)], str(tmp_path), {}, 20, tmp_path / "o", tmp_path / "e", max_bytes=100_000)
    assert r.exit_code == 0 and r.stderr_truncated and (tmp_path / "e").stat().st_size <= 100_000

def test_stdout_capture_bounded_and_drained(tmp_path):
    exe = tmp_path / "e.py"; exe.write_text("for i in range(20000): print('y'*100)\n")
    r = run_bounded([sys.executable, str(exe)], str(tmp_path), {}, 30, tmp_path / "o", tmp_path / "e", max_bytes=50_000)
    assert r.stdout_lines == 20000 and r.stdout_truncated and (tmp_path / "o").stat().st_size <= 50_000

def test_workspace_symlink_escape_refused(fake_exe, tmp_path):
    t = task(tmp_path); (Path(t["workspace"]) / "evil").symlink_to("/etc")
    with pytest.raises(AdapterUnavailable, match="symlink"): adapter(fake_exe, tmp_path).execute(cfg(), t, tmp_path / "run")

def test_argv_must_be_list_of_str(tmp_path):
    with pytest.raises(AssertionError): run_bounded("echo hi", str(tmp_path), {}, 5, tmp_path / "o", tmp_path / "e")

# ---------- normalizer on labeled SYNTHETIC events ----------
def test_normalize_tolerates_unknown_and_partial_events():
    n = ClaudeCodeAdapter(exe="c").normalize([{"type": "weird"}, {"type": "system", "subtype": "init"}, {"type": "assistant"},
        {"type": "result", "subtype": "error_during_execution", "is_error": True}])
    assert n["unrecognized_events"] == 1 and n["init_seen"] and n["resolved_model"] is None and n["result"]["is_error"]
    assert n["result"]["has_usage"] is False and n["result"]["usage"]["input_tokens"] is None

def test_normalize_resolved_model_falls_back_to_single_model_usage():
    n = ClaudeCodeAdapter(exe="c").normalize([{"type": "result", "subtype": "success", "is_error": False, "modelUsage": {"m-x": {}}}])
    assert n["resolved_model"] == "m-x"
    n = ClaudeCodeAdapter(exe="c").normalize([{"type": "result", "subtype": "success", "is_error": False, "modelUsage": {"a": {}, "b": {}}}])
    assert n["resolved_model"] is None and n["models_used"] == ["a", "b"]
