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

def build_export(private_dir, generated_at=None, task_ids=None):
    runs, cfgs = load_validated(private_dir)
    pub = [public_run(r, private_dir) for r in runs]
    executed = [r for r in pub if r["executed_confirmed"]]
    by_status = {}
    for r in pub: by_status[r["status"]] = by_status.get(r["status"], 0) + 1
    planned = set(); 
    for sp in sorted((Path(private_dir) / "plans").glob("*/plan_state.json")) if (Path(private_dir) / "plans").is_dir() else []:
        planned |= set(json.loads(sp.read_text())["planned"])
    recorded = {r["run_id"] for r in pub}
    by_status["not_run"] = by_status.get("not_run", 0) + len(planned - recorded) if planned - recorded else by_status.get("not_run", 0)
    by_status = {k: v for k, v in by_status.items() if v}
    return {"schema_version": SCHEMA_VERSION, "generated_at": generated_at or datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "suite_versions": sorted({r["suite_version"] for r in pub}),
            "counts": {"runs_planned": len(planned | recorded), "runs_recorded": len(pub), "runs_executed": len(executed), "configurations": len(cfgs), "by_status": by_status},
            "last_run_at": max((r["ended_at"] for r in executed if r["ended_at"]), default=None),
            "configs": cfgs, "runs": pub, "aggregates": aggregate_all(pub, task_ids)}

if __name__ == "__main__":
    priv = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "evidence-private")
    out = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "web/public/evidence/export.json")
    data = build_export(priv)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=1, sort_keys=True) + "\n")
    print(f"wrote {out}: {data['counts']}")
