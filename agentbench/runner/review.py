"""Evidence review: prepare redacted, publishable-candidate copies of per-run artifacts, then (only on a named reviewer's
approval) mark them publishable. Raw event streams, stderr and manifests are NEVER candidates: they stay private.
  python -m runner.review prepare [PRIVATE_DIR]            -> redacted copies + review_packet.md; nothing becomes publishable
  python -m runner.review approve REVIEWER [PRIVATE_DIR]   -> re-scans, then writes reviews/approved.json (needs a named person)"""
import hashlib, json, sys
from datetime import datetime, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from runner.redact import prepare_artifact, approve_artifact, RedactionError

CANDIDATES = [("tool_activity", "normalized_trace.json"), ("diff", "diff.patch")]   # sanitized summaries only; no agent prose, no raw events
MAX_PUBLIC_BYTES = 40_000

def _sha(b): return hashlib.sha256(b).hexdigest()

def _tool_activity(run_dir):
    """Reduce the normalized trace to what a reader needs: tool names, truncated commands, error flags, counts. No prose, no reasoning."""
    t = json.loads((run_dir / "normalized_trace.json").read_text())
    calls = [{"name": c["name"], "input": c["input"][:240], "is_error": c.get("is_error")} for c in t.get("tool_calls", [])]
    return json.dumps({"resolved_model": t.get("resolved_model"), "assistant_turns": t.get("assistant_turns"), "tool_calls": calls,
                       "unrecognized_events": t.get("unrecognized_events"), "note": "Agent prose and reasoning are never published."}, indent=1)

def prepare(private):
    private = Path(private); pub = private / "public"; pub.mkdir(exist_ok=True); (private / "reviews").mkdir(exist_ok=True)
    entries, report = [], []
    for rf in sorted((private / "runs").glob("*.json")):
        r = json.loads(rf.read_text()); rd = private / "run_data" / r["run_id"]
        cf = rd / "canary.private"; canaries = [cf.read_text().strip()] if cf.is_file() else []
        for kind, fname in CANDIDATES:
            src = rd / fname
            if not src.is_file(): continue
            if kind == "tool_activity":
                tmp = pub / f"{r['run_id']}.{kind}.src.json"; tmp.write_text(_tool_activity(rd)); path = tmp
            else: path = src
            art = {"id": f"{r['run_id']}-{kind}", "kind": kind, "path": str(path.relative_to(private)), "sha256": _sha(path.read_bytes()), "sanitization": "unreviewed", "publishable": False}
            entry, findings = prepare_artifact(art, private, pub, canaries)
            size = (private / entry["path"]).stat().st_size
            if size > MAX_PUBLIC_BYTES: findings = {**findings, "too_large": size}; entry["too_large"] = True
            entries.append({"run_id": r["run_id"], **entry}); report.append((r["run_id"], kind, size, findings))
    (private / "reviews" / "pending.json").write_text(json.dumps(entries, indent=1))
    lines = ["# AgentBench evidence review packet", "", f"Prepared {datetime.now(timezone.utc).isoformat(timespec='seconds')}. Nothing below is published until a named reviewer approves.", "",
             "Candidates are redacted copies of (a) sanitized tool activity (tool names, truncated commands, error flags; no prose or reasoning) and (b) code diffs.",
             "Raw event streams, stderr and manifests are withheld. `findings` lists what the redactor changed.", "",
             "| run | artifact | bytes | redactions |", "|---|---|---:|---|"]
    for rid, kind, size, f in report: lines.append(f"| {rid} | {kind} | {size} | {json.dumps(f) if f else 'none'} |")
    (private / "review_packet.md").write_text("\n".join(lines) + "\n")
    return entries, report

def approve(private, reviewer):
    private = Path(private); pend = json.loads((private / "reviews" / "pending.json").read_text()); done = []
    for e in pend:
        if e.get("too_large"): continue
        cf = private / "run_data" / e["run_id"] / "canary.private"; canaries = [cf.read_text().strip()] if cf.is_file() else []
        try: done.append({**approve_artifact({k: v for k, v in e.items() if k not in ("run_id", "too_large")}, private, reviewer, canaries), "run_id": e["run_id"]})
        except RedactionError as ex: raise SystemExit(f"NOT APPROVED {e['id']}: {ex}")
    out = {"reviewer": reviewer, "reviewed_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "artifacts": done}
    (private / "reviews" / "approved.json").write_text(json.dumps(out, indent=1)); return out

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["prepare"]: e, _ = prepare(a[1] if len(a) > 1 else ROOT / "evidence-private"); print(f"prepared {len(e)} candidates; see review_packet.md")
    elif a[:1] == ["approve"] and len(a) >= 2: o = approve(a[2] if len(a) > 2 else ROOT / "evidence-private", a[1]); print(f"approved {len(o['artifacts'])} artifacts by {o['reviewer']}")
    else: raise SystemExit(__doc__)
