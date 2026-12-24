"""Codex adapter tests. The event fixtures below are SYNTHETIC and follow Codex's DOCUMENTED item model; they are labelled as
such and are not benchmark output. They are replaced/extended by real captured events after the owner-approved smoke test."""
import json, sys
from pathlib import Path
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from runner.adapters.codex import CodexAdapter, AdapterUnavailable
from runner.approval import Approval, ApprovalRequired, check_can_run, record_spend

SYNTHETIC_EVENTS = [  # SYNTHETIC (documented shape, unverified against a live run)
    {"type": "thread.started", "thread_id": "T1"}, {"type": "turn.started"},
    {"type": "item.completed", "item": {"id": "i1", "type": "reasoning", "text": "PRIVATE REASONING"}},
    {"type": "item.completed", "item": {"id": "i2", "type": "command_execution", "command": "python -m pytest", "exit_code": 1, "status": "failed"}},
    {"type": "item.completed", "item": {"id": "i3", "type": "command_execution", "command": "python -m pytest", "exit_code": 0, "status": "completed"}},
    {"type": "item.completed", "item": {"id": "i4", "type": "file_change", "changes": [{"path": "src/a.py", "kind": "update"}], "status": "completed"}},
    {"type": "item.completed", "item": {"id": "i5", "type": "agent_message", "text": "PRIVATE PROSE"}},
    {"type": "turn.completed", "usage": {"input_tokens": 1000, "cached_input_tokens": 400, "output_tokens": 50, "reasoning_output_tokens": 20}},
]
def adapter(tmp_path=None, **kw): return CodexAdapter(exe="/usr/bin/codex", **kw)

def test_argv_never_contains_bypass_flags_and_is_an_array():
    a = adapter(); argv = a.build_argv({"config_id": "c"}, "PROMPT", "/w", "/l")
    assert argv[:3] == ["/usr/bin/codex", "exec", "--json"] and argv[-1] == "PROMPT"
    assert "-s" in argv and argv[argv.index("-s") + 1] == "workspace-write"
    assert not any("dangerously" in x for x in argv) and "danger-full-access" not in argv
    with pytest.raises(AdapterUnavailable): a.build_argv({"codex_sandbox": "danger-full-access"}, "P", "/w", "/l")
def test_env_is_allowlisted_and_holds_only_a_placeholder_credential(tmp_path, monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "should-not-pass"); monkeypatch.setenv("ANTHROPIC_API_KEY", "nope"); monkeypatch.delenv("CODEX_API_KEY", raising=False)
    env = adapter().build_env({}, tmp_path / "home", tmp_path / "tmp")
    assert env["CODEX_API_KEY"] == "proxy-injected" and "OPENAI_API_KEY" not in env and "ANTHROPIC_API_KEY" not in env
    assert env["CODEX_HOME"] == str(tmp_path / "home" / ".codex") and Path(env["CODEX_HOME"]).is_dir()
def test_normalize_records_actions_not_prose_or_reasoning():
    n = adapter().normalize(SYNTHETIC_EVENTS)
    assert n["init_seen"] and n["assistant_turns"] == 1
    blob = json.dumps(n); assert "PRIVATE REASONING" not in blob and "PRIVATE PROSE" not in blob
    assert [c["name"] for c in n["tool_calls"]] == ["command_execution", "command_execution", "file_change"]
    assert n["tool_calls"][0]["is_error"] is True and n["tool_calls"][1]["is_error"] is False
    u = n["result"]["usage"]; assert (u["input_tokens"], u["cache_read_tokens"], u["output_tokens"], u["reasoning_tokens"]) == (1000, 400, 50, 20)
    assert n["resolved_model"] is None and n["unrecognized_events"] == 0     # unknown stays unknown
def test_unrecognized_and_failed_turns():
    n = adapter().normalize([{"type": "mystery"}, {"type": "thread.started", "thread_id": "x"}, {"type": "turn.failed", "error": {"message": "401 unauthorized"}}])
    assert n["unrecognized_events"] == 1 and n["result"]["is_error"] is True and n["result"]["has_usage"] is False
def test_no_events_means_not_confirmed():
    n = adapter().normalize([]); assert n["result"] is None and not n["init_seen"]
def test_cost_is_null_without_a_price_table_and_estimated_with_one(tmp_path):
    u = adapter().normalize(SYNTHETIC_EVENTS)["result"]["usage"]
    assert adapter().estimate_cost("m1", u) == (None, None)
    pt = tmp_path / "p.json"; pt.write_text(json.dumps({"as_of": "2026-12-24", "source": "owner", "models": {"m1": {"input": 2.0, "cached_input": 0.5, "output": 8.0}}}))
    usd, at = adapter(price_table_path=pt).estimate_cost("m1", u)
    assert at == "2026-12-24" and usd == pytest.approx((600 * 2.0 + 400 * 0.5 + 50 * 8.0) / 1e6)
    assert adapter(price_table_path=pt).estimate_cost(None, u) == (None, None)       # unknown model: never guessed
def test_ledger_unobservable_harness_needs_max_runs_and_is_capped_by_it(tmp_path):
    base = dict(approved_by="o", approved_at="x", access_mode="api_key", total_budget_usd=10, per_run_usd=1, timeout_s=60)
    with pytest.raises(ApprovalRequired): Approval({**base, "cost_unobservable_harnesses": ["codex"]})
    ap = Approval({**base, "cost_unobservable_harnesses": ["codex"], "max_runs": 2}); led = tmp_path / "l.jsonl"
    record_spend(led, "r1", None, harness="codex"); check_can_run(ap, led, harness="codex")      # unknown codex cost does not block
    record_spend(led, "r2", None, harness="claude_code")
    with pytest.raises(ApprovalRequired): check_can_run(ap, led, harness="codex")                # max_runs reached
    ap2 = Approval({**base, "cost_unobservable_harnesses": ["codex"], "max_runs": 9}); 
    with pytest.raises(ApprovalRequired): check_can_run(ap2, led, harness="claude_code")         # unknown cost of a NON-declared harness still blocks
def test_refuses_without_approval(tmp_path):
    with pytest.raises(AdapterUnavailable): adapter().execute({"config_id": "c"}, {"workspace": str(tmp_path)}, tmp_path / "r")

# ---------- REAL captured output (codex-cli 0.180.0, run with no network route) ----------
def _real(name):
    return [json.loads(l) for l in (Path(__file__).parent / "fixtures" / name).read_text().splitlines()]
def test_real_failure_payload_parses_and_is_an_infrastructure_error_not_an_agent_timeout():
    from runner.adapters.codex import never_reached_model
    n = adapter().normalize(_real("codex_real_network_failure.jsonl"))
    assert n["init_seen"] and n["session_id"] and n["result"] is None and n["tool_calls"] == [] and n["errors"]
    assert never_reached_model(n)
def test_a_real_agent_timeout_is_still_a_timeout():
    from runner.adapters.codex import never_reached_model
    n = adapter().normalize(SYNTHETIC_EVENTS[:5])          # it ran tools, then ran out of time
    assert not never_reached_model(n)
    n2 = adapter().normalize(_real("codex_real_network_failure.jsonl") + [{"type": "item.completed", "item": {"id": "x", "type": "command_execution", "command": "ls", "exit_code": 0}}])
    assert not never_reached_model(n2)

def test_real_quota_refusal_is_a_provider_refusal_not_an_agent_failure():
    from runner.adapters.codex import provider_refused, never_reached_model
    n = adapter().normalize(_real("codex_real_quota_refusal.jsonl"))
    assert n["result"]["subtype"] == "turn_failed" and n["result"]["has_usage"] is False
    assert provider_refused(n) and not never_reached_model(n)
    # a turn that did real work and then failed is an agent failure, not a refusal
    assert not provider_refused(adapter().normalize(SYNTHETIC_EVENTS[:5] + [{"type": "turn.failed", "error": {"message": "Quota exceeded"}}]))

def test_real_successful_run_parses_completely():
    """Real codex-cli 0.180.0 output for BUG-01 (the agent's prose is in the fixture file, never in the normalized trace)."""
    ev = _real("codex_real_success.jsonl"); n = adapter().normalize(ev)
    assert n["unrecognized_events"] == 0 and n["assistant_turns"] == 2
    assert [c["name"] for c in n["tool_calls"]] == ["command_execution"] * 3
    assert [c["is_error"] for c in n["tool_calls"]] == [False, False, True]        # the third exited 128 (git outside a repo) after the tests passed
    u = n["result"]["usage"]; assert (u["input_tokens"], u["cache_read_tokens"], u["cache_write_tokens"], u["output_tokens"]) == (40160, 29777, 10371, 306)
    assert n["result"]["subtype"] == "success" and n["resolved_model"] is None      # events carry no model; the adapter reads Codex's own session file at run time
    assert "I’ll read TASK.md" not in json.dumps(n)
