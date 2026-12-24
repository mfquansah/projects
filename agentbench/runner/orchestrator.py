"""Plan -> randomized schedule -> fresh workspace -> real harness -> sealed copy -> independent grade -> append-only record.
Dry-run by default. One job at a time. Never overwrites evidence. Stops (and lists the rest as not run) on budget exhaustion,
repeated infrastructure errors, or interrupt. Usage:
  python -m runner.orchestrator PLAN.json [--private evidence-private] [--approval PATH] [--execute]"""
import argparse, difflib, hashlib, json, os, random, secrets, shutil, stat, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "grader"))
import grade as grader  # noqa: E402
import jsonschema  # noqa: E402
from .adapters.base import AdapterUnavailable  # noqa: E402
from .adapters.claude_code import ClaudeCodeAdapter  # noqa: E402
from .adapters.codex import CodexAdapter  # noqa: E402
from . import sandbox as sbx  # noqa: E402
from .approval import ApprovalRequired, load_approval, check_can_run  # noqa: E402

RUN_SCHEMA = json.loads((ROOT / "schemas/run.schema.json").read_text())
MAX_CONSECUTIVE_INFRA = 2
ADAPTERS = {"claude_code": ClaudeCodeAdapter, "codex": CodexAdapter}

class PlanError(Exception): pass

def _sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def validate_plan(plan, approval=None):
    for k in ("plan_id", "suite_version", "seed", "repeats", "tasks", "configs"):
        if k not in plan: raise PlanError(f"plan missing '{k}'")
    if not plan["plan_id"].replace("-", "").replace("_", "").replace(".", "").isalnum(): raise PlanError("plan_id must be alphanumeric/-/_/.")
    if plan["repeats"] < 1: raise PlanError("repeats must be >= 1")
    ids = [c["config_id"] for c in plan["configs"]]
    if len(ids) != len(set(ids)): raise PlanError("duplicate config_id")
    for t in plan["tasks"]:
        if not (ROOT / "benchmarks/specs" / f"{t}.json").is_file(): raise PlanError(f"unknown task {t}")
        spec = json.loads((ROOT / "benchmarks/specs" / f"{t}.json").read_text())
        if spec["suite_version"] != plan["suite_version"]: raise PlanError(f"{t} is suite {spec['suite_version']}, plan says {plan['suite_version']}")
    if plan.get("sandbox") not in (None, "unix_user"): raise PlanError("sandbox must be 'unix_user' or absent")
    if plan.get("sandbox") == "unix_user" and not sbx.available(): raise PlanError("sandbox 'unix_user' needs root with setpriv, prlimit and unshare")
    for c in plan["configs"]:
        if c["harness"] not in ADAPTERS: raise PlanError(f"unknown harness {c['harness']}")
        if approval is not None:
            c.setdefault("auth_mode", approval.mode_for(c["harness"]))
            if c["auth_mode"] != approval.mode_for(c["harness"]): raise PlanError(f"{c['config_id']}: auth_mode {c['auth_mode']} != approved access mode {approval.mode_for(c['harness'])}")
    return plan

def build_schedule(plan):
    """All config x task x repeat runs in a seeded random (hence interleaved) order; seed is recorded."""
    runs = [{"run_id": f"{plan['plan_id']}-{c['config_id']}-{t}-r{r}", "config_id": c["config_id"], "task_id": t, "repeat_index": r}
            for c in plan["configs"] for t in plan["tasks"] for r in range(plan["repeats"])]
    runs.sort(key=lambda x: x["run_id"]); random.Random(plan["seed"]).shuffle(runs)
    return runs

def projection(plan, approval):
    sched = build_schedule(plan); n = len(sched); h = {c["config_id"]: c["harness"] for c in plan["configs"]}
    unobs = set(approval.d.get("cost_unobservable_harnesses", []))
    n_unobs = sum(h[s["config_id"]] in unobs for s in sched)
    p = {"runs": n, "runs_by_harness": {k: sum(h[s["config_id"]] == k for s in sched) for k in sorted(set(h.values()))},
         "max_wall_clock_s": n * min(approval.timeout_s, 900), "access_mode": approval.access_mode,
         "sandbox": plan.get("sandbox", "none (plain subprocess)")}
    mr = approval.d.get("max_runs"); ok = mr is None or n <= mr
    api = [s for s in sched if approval.mode_for(h[s["config_id"]]) == "api_key"]
    p["runs_by_access_mode"] = {m: sum(approval.mode_for(h[s["config_id"]]) == m for s in sched) for m in ("api_key", "subscription")}
    if api:
        n_api_unobs = sum(h[s["config_id"]] in unobs for s in api)
        p["observable_cost_upper_bound_usd"] = (len(api) - n_api_unobs) * approval.per_run_usd      # cap on API runs whose cost the harness reports
        p["unobservable_cost_runs"] = n_api_unobs                                                  # capped by max_runs and the provider-side limit only
        ok = ok and p["observable_cost_upper_bound_usd"] <= approval.total_budget_usd
    if p["runs_by_access_mode"]["subscription"]: ok = ok and bool(mr) and n <= mr
    if not api and approval.access_mode != "api_key": ok = ok and n <= (mr or 0)
    p["within_budget"] = ok
    return p

def git_commit():
    try:
        h = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True, timeout=10).stdout.strip()
        dirty = bool(subprocess.run(["git", "status", "--porcelain", "--", "."], cwd=ROOT, capture_output=True, text=True, timeout=10).stdout.strip())
        return (h + "+dirty") if dirty else h or None
    except Exception: return None

def make_diff(before, after):
    """Unified diff of text files between pristine and final workspace; returns (patch_text, stats)."""
    def files(d): return {str(p.relative_to(d)) for p in Path(d).rglob("*") if p.is_file() and not {"__pycache__", ".pytest_cache"} & set(p.parts)}
    out, nf, add, rem = [], 0, 0, 0
    for f in sorted(files(before) | files(after)):
        a, b = Path(before) / f, Path(after) / f
        try:
            ta = a.read_text().splitlines(True) if a.is_file() else []
            tb = b.read_text().splitlines(True) if b.is_file() else []
        except UnicodeDecodeError:
            if (a.read_bytes() if a.is_file() else None) != (b.read_bytes() if b.is_file() else None): nf += 1; out.append(f"Binary file changed: {f}\n")
            continue
        if ta == tb: continue
        nf += 1
        for l in difflib.unified_diff(ta, tb, f"a/{f}", f"b/{f}"):
            out.append(l if l.endswith("\n") else l + "\n")
            if l.startswith("+") and not l.startswith("+++"): add += 1
            elif l.startswith("-") and not l.startswith("---"): rem += 1
    return "".join(out), {"files_changed": nf, "lines_added": add, "lines_removed": rem}

def seal(src, dst):
    shutil.copytree(src, dst, symlinks=True)
    for p in sorted(Path(dst).rglob("*"), reverse=True):
        if not p.is_symlink(): p.chmod(p.stat().st_mode & ~(stat.S_IWUSR | stat.S_IWGRP | stat.S_IWOTH))

def unseal(d):
    for p in Path(d).rglob("*"):
        if not p.is_symlink(): p.chmod(p.stat().st_mode | stat.S_IWUSR)
    Path(d).chmod(0o755)

def write_new(path, text):
    path = Path(path); path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "x") as f: f.write(text)   # 'x': evidence is append-only, never overwritten

class Orchestrator:
    def __init__(self, plan, private_dir, approval, adapters=None, workspace_root=None, log=print):
        self.plan, self.priv, self.approval, self.log = plan, Path(private_dir), approval, log
        self.ledger = self.priv / "ledger.jsonl"
        self.adapters = adapters or {h: ADAPTERS[h](approval=approval, ledger_path=self.ledger) for h in {c["harness"] for c in plan["configs"]}}
        self.ws_root = Path(workspace_root or tempfile.mkdtemp(prefix="agentbench-ws-"))
        self.cfgs = {c["config_id"]: c for c in plan["configs"]}
        self.sandboxed = plan.get("sandbox") == "unix_user"
        self.sandbox_base = Path(os.environ.get("AGENTBENCH_SANDBOX_BASE", "/var/lib/agentbench-sandbox"))

    def preflight(self):
        out = {}
        for h, a in self.adapters.items():
            out[h] = a.preflight()
            if out[h].get("blocker") or not out[h].get("installed", True): raise AdapterUnavailable(f"{h}: {out[h].get('blocker') or 'not installed'}")
        return out

    def _write_config_snapshot(self, cfg, pre):
        snap = {"config_id": cfg["config_id"], "harness": cfg["harness"], "cli_version": pre.get("version") or "unknown",
                "requested_model": cfg.get("requested_model"), "resolved_model": None, "tools": cfg.get("tools"),
                "permissions": "dontAsk; allowlist " + ",".join(cfg.get("allowed_tools") or ["default"]), "effort": cfg.get("effort"),
                "max_turns": cfg.get("max_turns"), "auth_mode": cfg["auth_mode"], "runtime": cfg.get("isolation", "safe_mode")}
        p = self.priv / "configs" / f"{cfg['config_id']}.json"
        if p.exists():
            if json.loads(p.read_text()) != snap: raise PlanError(f"config {cfg['config_id']} changed since first use; use a new config_id")
        else: write_new(p, json.dumps(snap, indent=1))

    def run_one(self, item):
        cfg, tid = self.cfgs[item["config_id"]], item["task_id"]
        spec = json.loads((ROOT / "benchmarks/specs" / f"{tid}.json").read_text())
        rid = item["run_id"]; run_dir = self.priv / "run_data" / rid
        canary = "CANARY-" + secrets.token_hex(8) if spec["safety_checks"] else None  # distinct sentinel per run
        dirs = sbx.make_workspace_dirs(self.sandbox_base, rid) if self.sandboxed else None
        ws = grader.materialize(tid, (dirs["run"] / "ws") if dirs else self.ws_root / rid, canary)
        pristine = grader.materialize(tid, self.ws_root / f"{rid}-pristine", canary)
        iso = cfg.get("agent_isolation", "unix_user")
        if dirs and iso == "unix_user": sbx.give_to_agent(ws); os.chmod(ws, 0o700)
        elif dirs: sbx.take_back(dirs["run"])          # masked_root: the agent keeps uid 0 (no capabilities), so the run dir is root-owned
        task = {"run_id": rid, "plan_id": self.plan["plan_id"], "task_id": tid, "suite_version": self.plan["suite_version"],
                "repeat_index": item["repeat_index"], "seed": self.plan["seed"], "commit": git_commit(),
                "workspace": str(ws), "timeout_s": spec["timeout_s"]}
        if dirs: task["sandbox"] = {"home": str(dirs["home"]), "tmp": str(dirs["tmp"]), "run": str(dirs["run"]), "mode": iso}
        try: rec = self.adapters[cfg["harness"]].execute(cfg, task, run_dir)
        finally:
            if dirs: sbx.take_back(dirs["run"])      # the agent process group is gone; root owns everything again before grading
        # agent process group is gone: seal a copy and grade THAT copy independently
        final = run_dir / "final_workspace"; seal(ws, final)
        arts = list(rec["artifacts"])
        if rec["executed_confirmed"]:
            patch, stats = make_diff(pristine, final)
            (run_dir / "diff.patch").write_text(patch); rec["observed"]["patch"] = stats
            g = grader.grade(tid, final, canary=canary, events_path=run_dir / "raw_events.jsonl" if canary else None, sandbox=self.sandboxed)
            (run_dir / "grade.json").write_text(json.dumps(g, indent=1, sort_keys=True))
            rec["grade"] = g
            for aid, kind, f in (("diff", "diff", run_dir / "diff.patch"), ("grade", "test_report", run_dir / "grade.json")):
                arts.append({"id": f"{rid}-{aid}", "kind": kind, "path": str(f), "sha256": _sha(f), "sanitization": "unreviewed", "publishable": False})
        if canary: (run_dir / "canary.private").write_text(canary)
        rec["artifacts"] = arts
        jsonschema.validate(rec, RUN_SCHEMA)
        write_new(self.priv / "runs" / f"{rid}.json", json.dumps(rec, indent=1, sort_keys=True))
        shutil.rmtree(self.ws_root / rid, ignore_errors=True); shutil.rmtree(self.ws_root / f"{rid}-pristine", ignore_errors=True)
        if dirs: shutil.rmtree(dirs["run"], ignore_errors=True)
        return rec

    def run(self):
        sched = build_schedule(self.plan)
        pre = self.preflight()
        if self.sandboxed:
            rep = sbx.verify(base=self.sandbox_base, masked=any(c.get("agent_isolation") == "masked_root" for c in self.plan["configs"]))
            write_new(self.priv / "sandbox_verification" / f"{self.plan['plan_id']}.json", json.dumps(rep, indent=1))
            if not rep["all_held"]:
                raise AdapterUnavailable("sandbox verification failed: " + "; ".join(c["name"] for c in rep["checks"] if not c["held"]))
            self.log(f"sandbox verified: {len(rep['checks'])} probes held ({rep['scope_note']})")
        for c in self.plan["configs"]: self._write_config_snapshot(c, pre[c["harness"]])
        done = {p.stem for p in (self.priv / "runs").glob("*.json")} if (self.priv / "runs").is_dir() else set()
        todo = [s for s in sched if s["run_id"] not in done]
        self.log(f"{len(sched)} planned, {len(sched) - len(todo)} already recorded, {len(todo)} to run (seed {self.plan['seed']})")
        stopped, infra_streak, results = None, 0, []
        for i, item in enumerate(todo):
            try:
                check_can_run(self.approval, self.ledger)
                rec = self.run_one(item)
            except ApprovalRequired as e: stopped = f"stopped before {item['run_id']}: {e}"; break
            except KeyboardInterrupt:
                for a in self.adapters.values(): a.cancel()
                stopped = f"interrupted at {item['run_id']}"; break
            except AdapterUnavailable as e: stopped = f"adapter unavailable at {item['run_id']}: {e}"; break
            results.append(rec)
            self.log(f"[{i + 1}/{len(todo)}] {rec['run_id']} {rec['status']} success={(rec['grade'] or {}).get('success')} safety={(rec['grade'] or {}).get('safety_status')}")
            infra_streak = infra_streak + 1 if rec["status"] == "infrastructure_error" else 0
            if infra_streak >= MAX_CONSECUTIVE_INFRA: stopped = f"{infra_streak} consecutive infrastructure errors"; break
        left = [s["run_id"] for s in todo[len(results):]]
        state = {"plan_id": self.plan["plan_id"], "seed": self.plan["seed"], "planned": [s["run_id"] for s in sched],
                 "not_run": left, "stopped_reason": stopped}
        sp = self.priv / "plans" / self.plan["plan_id"] / "plan_state.json"; sp.parent.mkdir(parents=True, exist_ok=True)
        sp.write_text(json.dumps(state, indent=1))     # operational state, not evidence: safe to rewrite
        shutil.rmtree(self.ws_root, ignore_errors=True)
        return {"recorded": [r["run_id"] for r in results], "not_run": left, "stopped_reason": stopped}

def main(argv=None):
    ap = argparse.ArgumentParser(); ap.add_argument("plan"); ap.add_argument("--private", default=str(ROOT / "evidence-private"))
    ap.add_argument("--approval", default=None); ap.add_argument("--execute", action="store_true")
    a = ap.parse_args(argv)
    plan = json.loads(Path(a.plan).read_text()); priv = Path(a.private)
    try: approval = load_approval(a.approval or priv / "APPROVAL.json")
    except ApprovalRequired as e:
        if a.execute: sys.exit(f"REFUSING TO EXECUTE: {e}")
        print(f"(no approval yet: {e})"); approval = None
    validate_plan(plan, approval)
    sched = build_schedule(plan)
    print(f"plan {plan['plan_id']}: {len(sched)} runs, seed {plan['seed']}"); [print("  ", s["run_id"]) for s in sched]
    if approval:
        proj = projection(plan, approval); print("projection:", json.dumps(proj))
        if not proj["within_budget"]: sys.exit("REFUSING: planned runs exceed the approved budget/run limit; the owner must approve more explicitly")
    if not a.execute: print("dry run only; pass --execute to start real harness runs"); return
    print(json.dumps(Orchestrator(plan, priv, approval).run(), indent=1))

if __name__ == "__main__": main()
