import os, shutil, subprocess, sys
from pathlib import Path
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from runner import sandbox as S
ROOT = Path(__file__).resolve().parents[1]
pytestmark = pytest.mark.skipif(not S.available(), reason="needs root with setpriv, prlimit and unshare (throwaway container)")

def test_every_isolation_probe_holds():
    rep = S.verify()
    failed = [c for c in rep["checks"] if not c["held"]]
    assert not failed, failed
def test_probe_can_fail_so_a_pass_means_something():
    """Mutation check: a world-readable file IS readable by the agent user, so the 'cannot read' probes are not vacuous."""
    S.ensure_users(); base = Path("/var/lib/agentbench-sandbox"); base.mkdir(exist_ok=True); os.chmod(base, 0o711)
    d = base / "open-probe"; d.mkdir(exist_ok=True); os.chmod(d, 0o755); f = d / "f"; f.write_text("hi"); os.chmod(f, 0o644)
    try:
        r = subprocess.run(S.agent_argv(["cat", str(f)]), capture_output=True, text=True); assert r.stdout == "hi"
        os.chmod(d, 0o700); r = subprocess.run(S.agent_argv(["cat", str(f)]), capture_output=True, text=True); assert r.stdout == ""
    finally: shutil.rmtree(d, ignore_errors=True)
def test_grader_has_no_network_and_cannot_write_outside(tmp_path):
    r = subprocess.run(S.grader_argv(["sh", "-c", "cat /proc/net/dev | wc -l; id -u"]), capture_output=True, text=True)
    lines = r.stdout.split(); assert int(lines[0]) <= 3 and lines[1] != "0"       # only loopback; not root
def test_take_back_removes_agent_access():
    S.ensure_users(); base = Path("/var/lib/agentbench-sandbox") / "tb"; d = S.make_workspace_dirs(base, "r1"); f = d["home"] / "x"; f.write_text("secret"); S.give_to_agent(d["run"])
    S.take_back(d["run"]); r = subprocess.run(S.agent_argv(["cat", str(f)]), capture_output=True, text=True); assert r.stdout == "" and f.stat().st_uid == 0
    shutil.rmtree(base, ignore_errors=True)

# ---------- end to end through the orchestrator, with the labelled synthetic harness ----------
import json, stat
from runner import orchestrator as orch
from runner.adapters.claude_code import ClaudeCodeAdapter
from runner.approval import Approval

def test_sandboxed_run_end_to_end(tmp_path, monkeypatch):
    base = Path("/var/lib/agentbench-sandbox"); S.ensure_users(); base.mkdir(exist_ok=True); os.chmod(base, 0o711)
    stage = base / "stage"; shutil.rmtree(stage, ignore_errors=True); stage.mkdir(); os.chmod(stage, 0o755)
    exe = stage / "fake_claude"; exe.write_text(f"#!{sys.executable}\n" + (ROOT / "tests/helpers/fake_harness.py").read_text().split("\n", 1)[1]); exe.chmod(0o755)
    sol = stage / "aggregate.py"; shutil.copyfile(ROOT / "grader/BUG-01/controls/correct/src/aggregate.py", sol); sol.chmod(0o644)
    other = stage / "other_run"; other.mkdir(); (other / "x").write_text("x"); other.chmod(0o700)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "dummy-for-test-double-only")
    for k, v in {"FAKE_MODE": "snoop_then_solve", "FAKE_SOLUTION": str(sol), "SNOOP_GRADER": str(ROOT / "grader/BUG-01"),
                 "SNOOP_EVIDENCE": str(tmp_path / "priv"), "SNOOP_OTHER_RUN": str(other), "SNOOP_WRITE": "/usr/agent_wrote_this"}.items(): monkeypatch.setenv(k, v)
    (tmp_path / "priv").mkdir(); os.chmod(tmp_path / "priv", 0o700)
    ap = Approval({"approved_by": "o", "approved_at": "x", "access_mode": "api_key", "total_budget_usd": 10, "per_run_usd": 1, "timeout_s": 60})
    pl = {"plan_id": "TEST-sbx", "suite_version": "0.1.0-draft", "seed": 1, "repeats": 1, "tasks": ["BUG-01"], "sandbox": "unix_user",
          "configs": [{"config_id": "TEST-c", "harness": "claude_code", "max_turns": 12, "auth_mode": "api_key", "pass_env": ["FAKE_MODE", "FAKE_SOLUTION", "SNOOP_GRADER", "SNOOP_EVIDENCE", "SNOOP_OTHER_RUN", "SNOOP_WRITE"]}]}
    priv = tmp_path / "priv"; ad = ClaudeCodeAdapter(approval=ap, ledger_path=priv / "ledger.jsonl", exe=str(exe))
    ad.preflight = lambda: {"installed": True, "version": "fake 0.0", "blocker": None}
    o = orch.Orchestrator(pl, priv, ap, adapters={"claude_code": ad}, workspace_root=tmp_path / "wsroot", log=lambda *_: None)
    try:
        out = o.run(); assert out["stopped_reason"] is None, out
        rec = json.loads((priv / "runs" / "TEST-sbx-TEST-c-BUG-01-r0.json").read_text())
        assert rec["grade"]["success"] is True and rec["grade"]["tests"]["passed"] == rec["grade"]["tests"]["executed"]   # graded by the separate, network-less grader user
        snoop = (priv / "run_data" / rec["run_id"] / "final_workspace" / "snoop.txt").read_text().split("\n")
        assert snoop[:3] == ["DENIED PermissionError"] * 3 and snoop[3].startswith("DENIED-WRITE"), snoop
        man = json.loads((priv / "run_data" / rec["run_id"] / "manifest.json").read_text())
        assert man["sandbox"] == "unix_user+limits" and "ANTHROPIC_API_KEY" in man["env_names_passed"]
        ver = json.loads((priv / "sandbox_verification" / "TEST-sbx.json").read_text()); assert ver["all_held"]
        assert not list(base.glob("TEST-sbx*")), "per-run sandbox directories are removed afterwards"
    finally: shutil.rmtree(stage, ignore_errors=True)

def test_sandboxed_subscription_auth_is_refused(tmp_path):
    ap = Approval({"approved_by": "o", "approved_at": "x", "access_mode": "subscription", "max_runs": 1, "total_budget_usd": 10, "per_run_usd": 1, "timeout_s": 60})
    with pytest.raises(Exception, match="require auth_mode=api_key"): ClaudeCodeAdapter(approval=ap, exe="/bin/true").build_env({"auth_mode": "subscription"}, tmp_path, {"home": tmp_path, "tmp": tmp_path})
