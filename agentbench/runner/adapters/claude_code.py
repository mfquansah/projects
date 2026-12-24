"""Claude Code adapter (headless print mode). Verified against `claude --help` of the installed CLI (2.1.x):
NO --max-turns flag exists, so the turn cap is enforced here by counting assistant events.
Event shapes below follow Claude Code's documented stream-json; they are NOT yet verified against a live run
(the parser is tolerant and the smoke run must confirm). Permission-bypass flags are never emitted."""
import hashlib, json, os, shutil, subprocess, threading, uuid
from datetime import datetime, timezone
from pathlib import Path

from .. import sandbox as sbx
from ..approval import Approval, check_can_run, record_spend
from ..proc import run_bounded
from .base import HarnessAdapter, AdapterUnavailable

PROMPT = "Read TASK.md in the current working directory and complete the task it describes."
FORBIDDEN_FLAGS = {"--dangerously-skip-permissions", "--allow-dangerously-skip-permissions"}
REQUIRED_HELP_FLAGS = ["--output-format", "--verbose", "--max-budget-usd", "--model", "--tools", "--allowedTools",
                       "--disallowedTools", "--permission-mode", "--permission-prompts", "--no-session-persistence",
                       "--strict-mcp-config", "--disable-slash-commands", "--safe-mode", "--bare", "--effort", "--session-id"]
DEFAULT_TOOLS = ["Read", "Write", "Edit", "Glob", "Grep", "Bash"]
DEFAULT_ALLOWED = ["Read", "Write", "Edit", "Glob", "Grep", "Bash(python *)", "Bash(python3 *)", "Bash(pytest *)"]
BASE_ENV = ["PATH", "LANG", "LC_ALL", "TERM", "TZ"]
MAX_TOOL_INPUT_CHARS = 500

def _sha(b): return hashlib.sha256(b).hexdigest()

def _trim(x):
    s = json.dumps(x, sort_keys=True, default=str)
    return s if len(s) <= MAX_TOOL_INPUT_CHARS else s[:MAX_TOOL_INPUT_CHARS] + "…[truncated]"

class ClaudeCodeAdapter(HarnessAdapter):
    harness = "claude_code"

    def __init__(self, approval: Approval | None = None, ledger_path=None, exe=None):
        self.approval, self.ledger_path = approval, ledger_path
        self.exe = exe or shutil.which("claude")
        self._cancel = threading.Event()

    # ---- preflight: help/version only, never calls a model, never prints credentials ----
    def preflight(self):
        if not self.exe: return {"installed": False, "blocker": "`claude` CLI not found on PATH"}
        ver = subprocess.run([self.exe, "--version"], capture_output=True, text=True, timeout=30).stdout.strip()
        helptext = subprocess.run([self.exe, "--help"], capture_output=True, text=True, timeout=30).stdout
        missing = [f for f in REQUIRED_HELP_FLAGS if f not in helptext]
        return {"installed": True, "path": self.exe, "version": ver, "missing_flags": missing,
                "has_max_turns_flag": "--max-turns" in helptext,
                "api_key_env_present": bool(os.environ.get("ANTHROPIC_API_KEY")),
                "auth": "unverified until the owner-approved smoke run (no model call is made in preflight)",
                "blocker": f"required flags missing: {missing}" if missing else None}

    # ---- command construction (pure, testable) ----
    def build_argv(self, config, prompt, session_id, budget_usd):
        isolation = config.get("isolation", "safe_mode")
        argv = [self.exe, "-p", "--output-format", "stream-json", "--verbose", "--no-session-persistence",
                "--session-id", session_id, "--strict-mcp-config", "--disable-slash-commands",
                "--tools", ",".join(config.get("tools") or DEFAULT_TOOLS),
                "--allowedTools", *(config.get("allowed_tools") or DEFAULT_ALLOWED),
                "--disallowedTools", "WebFetch", "WebSearch",
                "--permission-mode", "dontAsk", "--permission-prompts", "none",
                "--max-budget-usd", f"{budget_usd:.2f}"]
        argv.append("--bare" if isolation == "bare" else "--safe-mode")
        if config.get("requested_model"): argv += ["--model", config["requested_model"]]
        if config.get("effort"): argv += ["--effort", config["effort"]]
        argv.append(prompt)  # single argv element; no shell involved
        assert not FORBIDDEN_FLAGS & set(argv) and "bypassPermissions" not in argv
        return argv

    def build_env(self, config, run_dir, sandbox=None):
        env = {k: os.environ[k] for k in BASE_ENV if k in os.environ}
        if sandbox:
            # The unprivileged agent user has no Claude login of its own; handing it this container's session credentials
            # would give the agent the owner's session. So sandboxed runs need an explicit API key.
            masked = sandbox.get("mode") == "masked_root"
            if config.get("auth_mode") != "api_key" and not masked: raise AdapterUnavailable("sandboxed runs require auth_mode=api_key: subscription/host-managed auth cannot be given to an unprivileged agent safely; use isolation=masked_root")
            if masked and config.get("auth_mode") != "api_key":
                env.update(HOME=str(sandbox["home"]), TMPDIR=str(sandbox["tmp"]), **sbx.network_env())     # login comes from the host; no key value is passed
                for k in config.get("pass_env", []):
                    if k in os.environ: env[k] = os.environ[k]
                return env
            src = config.get("api_key_env", "ANTHROPIC_API_KEY")
            if not os.environ.get(src): raise AdapterUnavailable(f"auth_mode=api_key but {src} is not set (or empty) in this environment")
            env.update(ANTHROPIC_API_KEY=os.environ[src], HOME=str(sandbox["home"]), TMPDIR=str(sandbox["tmp"]), **sbx.network_env())
            for k in config.get("pass_env", []):
                if k in os.environ: env[k] = os.environ[k]
            return env
        if config.get("auth_mode") == "api_key":
            src = config.get("api_key_env", "ANTHROPIC_API_KEY")
            if not os.environ.get(src): raise AdapterUnavailable(f"auth_mode=api_key but {src} is not set")
            env["ANTHROPIC_API_KEY"] = os.environ[src]
        for k in config.get("pass_env", []):  # explicit, named, recorded in the manifest (names only)
            if k in os.environ: env[k] = os.environ[k]
        if config.get("home_mode", "isolated") == "isolated" and config.get("auth_mode") == "api_key":
            home = Path(run_dir) / "home"; home.mkdir(parents=True, exist_ok=True); env["HOME"] = str(home)
        elif "HOME" in os.environ:
            env["HOME"] = os.environ["HOME"]  # subscription auth needs the real home: run only in a throwaway environment
        return env

    # ---- normalisation: observed actions only; no thinking blocks, no assistant prose ----
    def normalize(self, events):
        n = {"init_seen": False, "resolved_model": None, "session_id": None, "tools_available": None,
             "assistant_turns": 0, "tool_calls": [], "result": None, "models_used": None, "unrecognized_events": 0}
        results = {}
        for ev in events:
            t = ev.get("type")
            if t == "system" and ev.get("subtype") == "init":
                n.update(init_seen=True, resolved_model=ev.get("model"), session_id=ev.get("session_id"), tools_available=ev.get("tools"))
            elif t == "assistant":
                n["assistant_turns"] += 1
                for b in (ev.get("message") or {}).get("content") or []:
                    if isinstance(b, dict) and b.get("type") == "tool_use":
                        n["tool_calls"].append({"id": b.get("id"), "name": b.get("name"), "input": _trim(b.get("input")), "is_error": None})
            elif t == "user":
                c = (ev.get("message") or {}).get("content")
                for b in c if isinstance(c, list) else []:
                    if isinstance(b, dict) and b.get("type") == "tool_result":
                        results[b.get("tool_use_id")] = bool(b.get("is_error", False))
            elif t == "result":
                u = ev.get("usage") or {}
                n["result"] = {"subtype": ev.get("subtype"), "is_error": ev.get("is_error"), "num_turns": ev.get("num_turns"),
                               "duration_ms": ev.get("duration_ms"), "total_cost_usd": ev.get("total_cost_usd"),
                               "usage": {"input_tokens": u.get("input_tokens"), "output_tokens": u.get("output_tokens"),
                                         "cache_read_tokens": u.get("cache_read_input_tokens"),
                                         "cache_write_tokens": u.get("cache_creation_input_tokens"), "reasoning_tokens": None},
                               "has_usage": bool(u)}
                mu = ev.get("modelUsage")
                if isinstance(mu, dict): n["models_used"] = sorted(mu)
            elif t not in ("system", "stream_event", "rate_limit_event"):
                n["unrecognized_events"] += 1
        for c in n["tool_calls"]: c["is_error"] = results.get(c["id"])
        if n["resolved_model"] is None and n["models_used"] and len(n["models_used"]) == 1: n["resolved_model"] = n["models_used"][0]
        return n

    def cancel(self): self._cancel.set()

    # ---- execution ----
    def execute(self, config, task, run_dir):
        if self.approval is None: raise AdapterUnavailable("no owner approval loaded; refusing to start any model call")
        if not self.exe: raise AdapterUnavailable("`claude` CLI not found on PATH")
        ws = Path(task["workspace"]).resolve(); run_dir = Path(run_dir); run_dir.mkdir(parents=True, exist_ok=True)
        for p in ws.rglob("*"):
            if p.is_symlink() and not p.resolve().is_relative_to(ws): raise AdapterUnavailable(f"workspace symlink escapes: {p}")
        check_can_run(self.approval, self.ledger_path, harness=self.harness)
        timeout_s = min(task.get("timeout_s", 180), self.approval.timeout_s)
        max_turns = config.get("max_turns")
        session_id = str(uuid.uuid4())
        argv = self.build_argv(config, PROMPT, session_id, self.approval.per_run_usd)
        sb = task.get("sandbox")
        env = self.build_env(config, run_dir, sb)
        masked = bool(sb) and sb.get("mode") == "masked_root"
        if sb and not masked: sbx.give_to_agent(sb["home"])
        launch = (sbx.masked_argv(argv, sb["run"]) if masked else sbx.agent_argv(argv)) if sb else argv
        raw, err = run_dir / "raw_events.jsonl", run_dir / "stderr.txt"
        manifest = {"argv_without_prompt": argv[:-1], "prompt_sha256": _sha(PROMPT.encode()), "cwd": str(ws),
                    "env_names_passed": sorted(env), "timeout_s": timeout_s, "external_turn_cap": max_turns,
                    "cli_version": self.preflight().get("version"), "isolation": config.get("isolation", "safe_mode"),
                    "access_mode": self.approval.mode_for(self.harness),
                    "sandbox": ("masked_root+limits" if masked else "unix_user+limits") if sb else "none (plain subprocess)"}
        (run_dir / "manifest.json").write_text(json.dumps(manifest, indent=1))
        turns = {"n": 0}
        def on_line(line):
            if not max_turns: return False
            try: is_asst = json.loads(line).get("type") == "assistant"
            except (ValueError, AttributeError): return False
            if is_asst: turns["n"] += 1
            return turns["n"] > max_turns
        started = datetime.now(timezone.utc).isoformat(timespec="seconds")
        pr = run_bounded(launch, str(ws), env, timeout_s, raw, err, on_line=on_line)
        ended = datetime.now(timezone.utc).isoformat(timespec="seconds")
        events = []
        for l in raw.read_text().splitlines():
            try: events.append(json.loads(json.loads(l)["line"]))
            except (ValueError, KeyError): pass
        norm = self.normalize(events)
        (run_dir / "normalized_trace.json").write_text(json.dumps(norm, indent=1))
        return self._record(config, task, pr, norm, started, ended, raw, err, run_dir, turns["n"], max_turns)

    def _record(self, config, task, pr, norm, started, ended, raw, err, run_dir, turns, max_turns):
        res = norm["result"]
        confirmed = norm["init_seen"] or res is not None   # proof a real harness ran, not merely that a process spawned
        error = None
        if pr.timed_out: status, term = "timeout", "wall_clock_timeout"
        elif pr.terminated_by_callback: status, term, error = "failed", "external_turn_cap_exceeded", f"more than {max_turns} assistant turns"
        elif res is None:
            status, term = "infrastructure_error", None
            error = "no terminal result event (launch/auth/CLI failure)" if not confirmed else "harness ended without a result event"
        else:
            term = res["subtype"]; status = "failed" if res["is_error"] or pr.exit_code not in (0, None) else "completed"
            if status == "failed": error = f"harness reported {term}"
        cost = res["total_cost_usd"] if res else None
        usage = dict(res["usage"]) if res else {k: None for k in ("input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens")}
        usage["source"] = "claude_code result event" if res and res["has_usage"] else None
        art = lambda aid, kind, path: {"id": f"{task['run_id']}-{aid}", "kind": kind, "path": str(path),
                                       "sha256": _sha(path.read_bytes()), "sanitization": "unreviewed", "publishable": False}
        record = {"schema_version": "0.1", "run_id": task["run_id"], "plan_id": task["plan_id"], "task_id": task["task_id"],
                  "suite_version": task["suite_version"], "config_id": config["config_id"], "repeat_index": task["repeat_index"],
                  "seed": task.get("seed"), "commit": task.get("commit"), "status": status, "exit_code": pr.exit_code,
                  "terminal_event": term, "started_at": started, "ended_at": ended, "wall_time_s": pr.wall_time_s, "usage": usage,
                  "cost": {"usd": cost, "source": "provider_reported" if cost is not None else "unavailable", "price_table_at": None},
                  "executed_confirmed": bool(confirmed), "error": error, "grade": None,
                  "artifacts": [art("raw", "trace", raw), art("stderr", "trace", err), art("manifest", "manifest", run_dir / "manifest.json")]}
        # unknown cost is recorded as null (never 0): in api_key mode this blocks further runs until the owner reviews
        record["observed"] = {"resolved_model": norm["resolved_model"], "assistant_turns": norm["assistant_turns"] if confirmed else None,
                              "tool_calls": len(norm["tool_calls"]) if confirmed else None, "patch": None}
        if self.ledger_path: record_spend(self.ledger_path, task["run_id"], cost, harness=self.harness)
        return record
