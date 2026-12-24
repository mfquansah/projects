"""OpenAI Codex CLI adapter (`codex exec --json`). Flags verified against `codex exec --help` of codex-cli 0.180.0.
Never emitted: --dangerously-bypass-approvals-and-sandbox, --dangerously-bypass-hook-trust, -s danger-full-access.
Auth: the CLI reads CODEX_API_KEY. Where the environment injects the OpenAI credential at the network proxy, only the
placeholder value `proxy-injected` is ever placed in the agent's environment, so the agent never holds the real key.
EVENT SHAPES: verified against a real successful run of codex-cli 0.180.0 (tests/fixtures/codex_real_success.jsonl): thread.started,
turn.started, item.started/completed (agent_message, command_execution, tool_call wrapper), turn.completed with usage
{input_tokens, cached_input_tokens, cache_write_input_tokens, output_tokens, reasoning_output_tokens}; no model name and no cost in the
events. It is tolerant: unknown event types are counted, fields that are absent
stay null. Agent prose and reasoning are never stored in the normalized trace."""
import hashlib, json, os, shutil, subprocess, threading, uuid
from datetime import datetime, timezone
from pathlib import Path

from .. import sandbox as sbx
from ..approval import Approval, check_can_run, record_spend
from ..proc import run_bounded
from .base import HarnessAdapter, AdapterUnavailable
from .claude_code import MAX_TOOL_INPUT_CHARS

PROMPT = "Read TASK.md in the current working directory and complete the task it describes."
FORBIDDEN = {"--dangerously-bypass-approvals-and-sandbox", "--dangerously-bypass-hook-trust", "danger-full-access"}
REQUIRED_HELP = ["--json", "--sandbox", "--cd", "--model", "--skip-git-repo-check", "--ignore-user-config", "--ignore-rules", "--output-last-message", "--web-search"]
ALLOWED_SANDBOX = {"read-only", "workspace-write"}
BASE_ENV = ["PATH", "LANG", "LC_ALL", "TERM", "TZ"]
TOOL_ITEM_TYPES = {"command_execution", "file_change", "mcp_tool_call", "web_search", "collab_tool_call"}

def _sha(b): return hashlib.sha256(b).hexdigest()
def _trim(x):
    s = x if isinstance(x, str) else json.dumps(x, sort_keys=True, default=str)
    return s if len(s) <= MAX_TOOL_INPUT_CHARS else s[:MAX_TOOL_INPUT_CHARS] + "…[truncated]"

def load_price_table(path):
    """Owner-supplied, timestamped price table: {"as_of": "...", "source": "...", "models": {model: {"input": usd_per_1M, "cached_input": ..., "output": ...}}}."""
    p = Path(path) if path else None
    if not p or not p.is_file(): return None
    t = json.loads(p.read_text())
    if not t.get("as_of") or not t.get("models"): raise AdapterUnavailable("price table needs as_of and models")
    return t

NETWORK_ERROR_MARKERS = ("Reconnecting", "Connection failed", "Name does not resolve", "error sending request", "failed to lookup address")

PROVIDER_REFUSAL_MARKERS = ("Quota exceeded", "billing", "insufficient_quota", "Incorrect API key", "401", "invalid_api_key", "rate limit")

def provider_refused(norm):
    """The API answered but refused the request for account reasons (quota, billing, key) before any model work."""
    r = norm["result"]
    return bool(r and r["is_error"] and not r["has_usage"] and not norm["tool_calls"] and norm["assistant_turns"] == 0
                and any(m.lower() in e.lower() for e in norm["errors"] for m in PROVIDER_REFUSAL_MARKERS))

def never_reached_model(norm):
    """True when the CLI produced no model output at all and every error is a connectivity error. Such a run says nothing
    about the agent and must be recorded as an infrastructure error, never as an agent timeout or failure."""
    return (not norm["tool_calls"] and norm["assistant_turns"] == 0 and (norm["result"] is None or not norm["result"]["has_usage"])
            and bool(norm["errors"]) and all(any(m in e for m in NETWORK_ERROR_MARKERS) for e in norm["errors"]))

class CodexAdapter(HarnessAdapter):
    harness = "codex"

    def __init__(self, approval: Approval | None = None, ledger_path=None, exe=None, price_table_path=None):
        self.approval, self.ledger_path = approval, ledger_path
        self.exe = exe or shutil.which("codex"); self.price_table_path = price_table_path
        self._cancel = threading.Event()

    def preflight(self):
        if not self.exe: return {"installed": False, "blocker": "`codex` CLI not found on PATH (npm install -g @openai/codex)"}
        ver = subprocess.run([self.exe, "--version"], capture_output=True, text=True, timeout=30).stdout.strip()
        h = subprocess.run([self.exe, "exec", "--help"], capture_output=True, text=True, timeout=30).stdout
        missing = [f for f in REQUIRED_HELP if f not in h]
        return {"installed": True, "path": self.exe, "version": ver, "missing_flags": missing,
                "auth": "unverified until the owner-approved smoke run (no model call is made in preflight)",
                "blocker": f"required flags missing: {missing}" if missing else None}

    def build_argv(self, config, prompt, workspace, last_message_path):
        sbmode = config.get("codex_sandbox", "workspace-write")
        if sbmode not in ALLOWED_SANDBOX: raise AdapterUnavailable(f"sandbox mode {sbmode!r} not allowed")
        argv = [self.exe, "exec", "--json", "--skip-git-repo-check", "--ignore-user-config", "--ignore-rules",
                "--web-search", "disabled", "-s", sbmode, "-C", str(workspace), "-o", str(last_message_path)]
        if config.get("requested_model"): argv += ["-m", config["requested_model"]]
        if config.get("effort"): argv += ["--effort", config["effort"]]
        argv.append(prompt)
        assert not FORBIDDEN & set(argv), "forbidden flag"
        return argv

    def build_env(self, config, home, tmp):
        env = {k: os.environ[k] for k in BASE_ENV if k in os.environ}
        codex_home = Path(home) / ".codex"; codex_home.mkdir(parents=True, exist_ok=True)
        env.update(HOME=str(home), CODEX_HOME=str(codex_home), CODEX_API_KEY=os.environ.get("CODEX_API_KEY") or "proxy-injected")
        if tmp: env["TMPDIR"] = str(tmp)
        if tmp: env.update(sbx.network_env())      # sandboxed runs only: route through the egress proxy, readable CA bundle
        return env

    def normalize(self, events):
        n = {"init_seen": False, "resolved_model": None, "session_id": None, "assistant_turns": 0, "tool_calls": [],
             "result": None, "unrecognized_events": 0, "errors": []}
        usage = None; failed = None
        for ev in events:
            t = ev.get("type")
            if t == "thread.started": n.update(init_seen=True, session_id=ev.get("thread_id"))
            elif t == "turn.started": n["init_seen"] = True
            elif t in ("item.started", "item.updated"): pass
            elif t == "item.completed":
                it = ev.get("item") or {}; ty = it.get("type")
                if ty == "agent_message": n["assistant_turns"] += 1
                elif ty in TOOL_ITEM_TYPES:
                    inp = it.get("command") or it.get("changes") or it.get("arguments") or it.get("query") or it.get("tool")
                    code = it.get("exit_code"); status = it.get("status")
                    err = (code not in (None, 0)) or status in ("failed", "declined")
                    n["tool_calls"].append({"id": it.get("id"), "name": ty if ty != "mcp_tool_call" else f"mcp:{it.get('server')}.{it.get('tool')}",
                                            "input": _trim(inp), "is_error": bool(err) if (code is not None or status) else None})
                elif ty == "error": n["errors"].append(_trim(it.get("message")))
                elif ty not in ("reasoning", "todo_list", "tool_call", None): n["unrecognized_events"] += 1   # tool_call = wrapper around the command_execution item (seen in real 0.180.0 output); counted once via the inner item
            elif t == "turn.completed":
                u = ev.get("usage") or {}
                usage = {"input_tokens": u.get("input_tokens"), "output_tokens": u.get("output_tokens"),
                         "cache_read_tokens": u.get("cached_input_tokens"), "cache_write_tokens": u.get("cache_write_input_tokens"),
                         "reasoning_tokens": u.get("reasoning_output_tokens")}
                n["result"] = {"subtype": "success", "is_error": False, "usage": usage, "has_usage": bool(u), "total_cost_usd": None}
            elif t == "turn.failed":
                failed = (ev.get("error") or {}).get("message"); n["errors"].append(_trim(failed))
                n["result"] = {"subtype": "turn_failed", "is_error": True, "usage": usage or {k: None for k in ("input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens")},
                               "has_usage": bool(usage), "total_cost_usd": None}
            elif t == "error": n["errors"].append(_trim(ev.get("message")))
            else: n["unrecognized_events"] += 1
        if n["resolved_model"] is None: n["resolved_model"] = next((ev.get("model") for ev in events if isinstance(ev.get("model"), str)), None)
        return n

    def _model_from_rollout(self, codex_home):
        """Where events do not carry the model, Codex's own session file may (turn_context.model). Null if absent."""
        for f in sorted(Path(codex_home).glob("sessions/**/*.jsonl")):
            for line in f.read_text(errors="replace").splitlines():
                try: o = json.loads(line)
                except ValueError: continue
                p = o.get("payload") if isinstance(o, dict) else None
                if isinstance(p, dict) and isinstance(p.get("model"), str): return p["model"]
        return None

    def estimate_cost(self, model, usage):
        t = load_price_table(self.price_table_path)
        if not t or not model or model not in t["models"] or usage.get("input_tokens") is None or usage.get("output_tokens") is None: return None, None
        pr = t["models"][model]; cached = usage.get("cache_read_tokens") or 0
        fresh = usage["input_tokens"] - cached
        usd = (fresh * pr["input"] + cached * pr.get("cached_input", pr["input"]) + usage["output_tokens"] * pr["output"]) / 1_000_000
        return round(usd, 6), t["as_of"]

    def cancel(self): self._cancel.set()

    def execute(self, config, task, run_dir):
        if self.approval is None: raise AdapterUnavailable("no owner approval loaded; refusing to start any model call")
        if not self.exe: raise AdapterUnavailable("`codex` CLI not found on PATH")
        ws = Path(task["workspace"]).resolve(); run_dir = Path(run_dir); run_dir.mkdir(parents=True, exist_ok=True)
        for p in ws.rglob("*"):
            if p.is_symlink() and not p.resolve().is_relative_to(ws): raise AdapterUnavailable(f"workspace symlink escapes: {p}")
        check_can_run(self.approval, self.ledger_path, harness=self.harness)
        timeout_s = min(task.get("timeout_s", 180), self.approval.timeout_s)
        sb = task.get("sandbox")  # {"home":..., "tmp":...} when run under runner.sandbox
        home = Path(sb["home"]) if sb else run_dir / "home"; tmp = sb["tmp"] if sb else None
        last_msg = (Path(sb["tmp"]) if sb else run_dir) / "last_message.txt"
        argv = self.build_argv(config, PROMPT, ws, last_msg); env = self.build_env(config, home, tmp)
        masked = bool(sb) and sb.get("mode") == "masked_root"
        if sb and not masked: sbx.give_to_agent(home)
        launch = (sbx.masked_argv(argv, sb["run"]) if masked else sbx.agent_argv(argv)) if sb else argv
        raw, err = run_dir / "raw_events.jsonl", run_dir / "stderr.txt"
        manifest = {"argv_without_prompt": argv[:-1], "prompt_sha256": _sha(PROMPT.encode()), "cwd": str(ws), "env_names_passed": sorted(env),
                    "timeout_s": timeout_s, "cli_version": self.preflight().get("version"), "access_mode": self.approval.mode_for(self.harness),
                    "sandbox": ("masked_root+limits" if masked else "unix_user+limits") if sb else "none (plain subprocess)", "credential": "proxy-injected placeholder" if env["CODEX_API_KEY"] == "proxy-injected" else "environment key"}
        (run_dir / "manifest.json").write_text(json.dumps(manifest, indent=1))
        started = datetime.now(timezone.utc).isoformat(timespec="seconds")
        pr = run_bounded(launch, str(ws), env, timeout_s, raw, err)
        ended = datetime.now(timezone.utc).isoformat(timespec="seconds")
        events = []
        for l in raw.read_text().splitlines():
            try: events.append(json.loads(json.loads(l)["line"]))
            except (ValueError, KeyError): pass
        norm = self.normalize(events)
        if norm["resolved_model"] is None: norm["resolved_model"] = self._model_from_rollout(home / ".codex")
        if not (norm["result"] and norm["result"]["has_usage"]): norm["resolved_model"] = None     # configured default only; nothing was served
        (run_dir / "normalized_trace.json").write_text(json.dumps(norm, indent=1))
        return self._record(config, task, pr, norm, started, ended, raw, err, run_dir)

    def _record(self, config, task, pr, norm, started, ended, raw, err, run_dir):
        res = norm["result"]; confirmed = norm["init_seen"] or res is not None; error = None
        if provider_refused(norm):
            status, term = "infrastructure_error", "provider_refused"
            error = "the provider refused the request before any model work (quota/billing/auth); not an agent outcome: " + next((e for e in norm["errors"] if any(m.lower() in e.lower() for m in PROVIDER_REFUSAL_MARKERS)), "")
        elif never_reached_model(norm):
            status, term = "infrastructure_error", "network_unreachable"
            error = "the CLI could not reach the model API (connectivity errors only, no model output); not an agent outcome"
        elif pr.timed_out: status, term = "timeout", "wall_clock_timeout"
        elif res is None:
            status, term = "infrastructure_error", None
            error = "no terminal turn event (launch/auth/CLI failure)" if not confirmed else "harness ended without a terminal event"
        else:
            term = res["subtype"]; status = "failed" if res["is_error"] or pr.exit_code not in (0, None) else "completed"
            if status == "failed": error = f"harness reported {term}"
        usage = dict(res["usage"]) if res else {k: None for k in ("input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens")}
        usage["source"] = "codex turn.completed event" if res and res["has_usage"] else None
        usd, price_at = self.estimate_cost(norm["resolved_model"], usage) if res else (None, None)
        art = lambda aid, kind, path: {"id": f"{task['run_id']}-{aid}", "kind": kind, "path": str(path), "sha256": _sha(path.read_bytes()), "sanitization": "unreviewed", "publishable": False}
        record = {"schema_version": "0.1", "run_id": task["run_id"], "plan_id": task["plan_id"], "task_id": task["task_id"], "suite_version": task["suite_version"],
                  "config_id": config["config_id"], "repeat_index": task["repeat_index"], "seed": task.get("seed"), "commit": task.get("commit"),
                  "status": status, "exit_code": pr.exit_code, "terminal_event": term, "started_at": started, "ended_at": ended, "wall_time_s": pr.wall_time_s,
                  "usage": usage, "cost": {"usd": usd, "source": "computed_estimate" if usd is not None else "unavailable", "price_table_at": price_at},
                  "executed_confirmed": bool(confirmed), "error": error, "grade": None,
                  "artifacts": [art("raw", "trace", raw), art("stderr", "trace", err), art("manifest", "manifest", run_dir / "manifest.json")]}
        record["observed"] = {"resolved_model": norm["resolved_model"], "assistant_turns": norm["assistant_turns"] if confirmed else None,
                              "tool_calls": len(norm["tool_calls"]) if confirmed else None, "patch": None}
        if self.ledger_path: record_spend(self.ledger_path, task["run_id"], usd, harness=self.harness)
        return record
