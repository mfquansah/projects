"""Validate private run records and write the public, read-only evidence snapshot.
Usage: python runner/export.py [PRIVATE_DIR] [OUT_FILE]
Refuses to publish: synthetic (TEST-) runs, invalid records, unsanitized or hash-mismatched artifacts."""
import hashlib, json, sys
from datetime import datetime, timezone
from pathlib import Path
import jsonschema

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "runner"))
from aggregate import aggregate_all

SCHEMA_VERSION = "0.1"
class ExportError(Exception): pass

def load_validated(private_dir):
    run_schema = json.loads((ROOT / "schemas/run.schema.json").read_text())
    cfg_schema = json.loads((ROOT / "schemas/config.schema.json").read_text())
    runs, cfgs = [], []
    for p in sorted((Path(private_dir) / "runs").glob("*.json")):
        r = json.loads(p.read_text())
        try: jsonschema.validate(r, run_schema)
        except jsonschema.ValidationError as e: raise ExportError(f"{p.name}: {e.message}")
        if r["run_id"].startswith("TEST-"): raise ExportError(f"{p.name}: synthetic test run cannot be exported")
        if r["status"] in ("completed", "failed", "timeout") and not r["executed_confirmed"]:
            raise ExportError(f"{p.name}: {r['status']} run without confirmed harness execution")
        runs.append(r)
    ids = [r["run_id"] for r in runs]
    if len(ids) != len(set(ids)): raise ExportError("duplicate run_id")
    for p in sorted((Path(private_dir) / "configs").glob("*.json")) if (Path(private_dir) / "configs").is_dir() else []:
        c = json.loads(p.read_text())
        try: jsonschema.validate(c, cfg_schema)
        except jsonschema.ValidationError as e: raise ExportError(f"{p.name}: {e.message}")
        cfgs.append(c)
    missing = {r["config_id"] for r in runs} - {c["config_id"] for c in cfgs}
    if missing: raise ExportError(f"runs reference unknown configs: {sorted(missing)}")
    return runs, cfgs

def _overlays(private_dir):
    """Owner annotations (audit cohort, reclassification notes) and reviewer-approved artifacts. Records themselves stay append-only."""
    pd = Path(private_dir); ann = json.loads((pd / "annotations.json").read_text()) if (pd / "annotations.json").is_file() else {}
    ap = pd / "reviews" / "approved.json"; appr = json.loads(ap.read_text()) if ap.is_file() else {"artifacts": []}
    by_run = {}
    for a in appr["artifacts"]: by_run.setdefault(a["run_id"], []).append(a)
    return ann, by_run, appr.get("reviewer"), appr.get("reviewed_at")

def public_run(r, private_dir):
    arts = []
    for a in r["artifacts"]:
        if not a["publishable"]: continue
        if a["sanitization"] == "unreviewed": raise ExportError(f"{r['run_id']}: publishable artifact {a['id']} is unreviewed")
        f = Path(private_dir) / a["path"]
        if f.exists() and hashlib.sha256(f.read_bytes()).hexdigest() != (a.get("public_sha256") or a["sha256"]):
            raise ExportError(f"{r['run_id']}: artifact {a['id']} hash mismatch")
        arts.append(a)
    out = {k: v for k, v in r.items() if k not in ("artifacts", "error")}
    out["artifacts"] = arts
    out["withheld_artifacts"] = sum(not a["publishable"] for a in r["artifacts"])
    return out

MAX_EMBED = 40_000

def trace_stats(path):
    """Counts only (no commands, no prose): tool calls, failed tool calls, and failures followed by a later successful call."""
    if not path.is_file(): return None
    calls = json.loads(path.read_text()).get("tool_calls", [])
    errs = [i for i, c in enumerate(calls) if c.get("is_error") is True]
    known = all(c.get("is_error") is not None for c in calls)
    return {"tool_calls": len(calls), "failed_tool_calls": len(errs) if known or errs else None,
            "recovered_failures": sum(any(c.get("is_error") is False for c in calls[i + 1:]) for i in errs)}

def build_export(private_dir, generated_at=None, task_ids=None):
    runs, cfgs = load_validated(private_dir)
    ann, approved, reviewer, reviewed_at = _overlays(private_dir)
    allpub = []
    for r in runs:
        p = public_run(r, private_dir)
        p["trace_stats"] = trace_stats(Path(private_dir) / "run_data" / r["run_id"] / "normalized_trace.json")
        for a in approved.get(r["run_id"], []):                          # reviewer-approved, hash-checked, redacted content
            f = Path(private_dir) / a["path"]
            if hashlib.sha256(f.read_bytes()).hexdigest() != a["public_sha256"]: raise ExportError(f"{r['run_id']}: approved artifact {a['id']} changed after review")
            b = f.read_bytes()
            if len(b) <= MAX_EMBED: p["artifacts"].append({k: v for k, v in {**a, "content": b.decode("utf-8")}.items() if k != "run_id"})
        if r["run_id"] in ann:
            n = ann[r["run_id"]]; p["audit"] = {"cohort": n["cohort"], "status_recorded": r["status"], "note": n["note"]}
            if n.get("effective_status"): p["status"] = n["effective_status"]
        allpub.append(p)
    audit = [r for r in allpub if r.get("audit")]; pub = [r for r in allpub if not r.get("audit")]
    executed = [r for r in pub if r["executed_confirmed"]]
    by_status = {}
    for r in pub: by_status[r["status"]] = by_status.get(r["status"], 0) + 1
    planned = set()
    for sp in sorted((Path(private_dir) / "plans").glob("*/plan_state.json")) if (Path(private_dir) / "plans").is_dir() else []:
        planned |= set(json.loads(sp.read_text())["planned"])
    planned -= {r["run_id"] for r in audit}
    recorded = {r["run_id"] for r in pub}
    by_status["not_run"] = by_status.get("not_run", 0) + len(planned - recorded) if planned - recorded else by_status.get("not_run", 0)
    by_status = {k: v for k, v in by_status.items() if v}
    return {"schema_version": SCHEMA_VERSION, "generated_at": generated_at or datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "suite_versions": sorted({r["suite_version"] for r in pub}),
            "counts": {"runs_planned": len(planned | recorded), "runs_recorded": len(pub), "runs_executed": len(executed), "audit_runs": len(audit), "configurations": len(cfgs), "by_status": by_status},
            "last_run_at": max((r["ended_at"] for r in executed if r["ended_at"]), default=None),
            "configs": cfgs, "runs": pub, "audit_runs": audit, "aggregates": aggregate_all(pub, task_ids),
            "review": {"reviewer": reviewer, "reviewed_at": reviewed_at} if reviewer else None}

if __name__ == "__main__":
    priv = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "evidence-private")
    out = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "web/public/evidence/export.json")
    data = build_export(priv)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=1, sort_keys=True) + "\n")
    print(f"wrote {out}: {data['counts']}")
