"""Owner approval + spend ledger. No model call may start without a valid APPROVAL.json written by the owner.
Caps are never raised automatically. A local timeout is not a billing cap; provider-side limits are separate."""
import json
from datetime import datetime, timezone
from pathlib import Path

class ApprovalRequired(Exception): pass

class Approval:
    def __init__(self, d):
        need = ["approved_by", "approved_at", "access_mode", "total_budget_usd", "per_run_usd", "timeout_s"]
        miss = [k for k in need if k not in d]
        if miss: raise ApprovalRequired(f"approval missing fields: {miss}")
        if d["access_mode"] not in ("api_key", "subscription", "mixed"): raise ApprovalRequired("access_mode must be api_key, subscription or mixed")
        if d["access_mode"] == "mixed":
            hm = d.get("harness_access_modes") or {}
            if not hm or set(hm.values()) - {"api_key", "subscription"}: raise ApprovalRequired("mixed access needs harness_access_modes mapping each harness to api_key or subscription")
            if not d.get("max_runs"): raise ApprovalRequired("mixed access needs an explicit max_runs")
        if not (0 < d["per_run_usd"] <= d["total_budget_usd"]): raise ApprovalRequired("need 0 < per_run_usd <= total_budget_usd")
        if not (0 < d["timeout_s"] <= 900): raise ApprovalRequired("timeout_s must be in (0, 900]")
        if d.get("cost_unobservable_harnesses") and not d.get("max_runs"): raise ApprovalRequired("cost_unobservable_harnesses needs an explicit max_runs")
        if d["access_mode"] == "subscription" and not d.get("max_runs"):
            raise ApprovalRequired("subscription-funded runs need an explicit max_runs")
        self.d = d
    def mode_for(self, harness):
        return (self.d.get("harness_access_modes") or {}).get(harness, self.d["access_mode"]) if self.d["access_mode"] == "mixed" else self.d["access_mode"]
    def __getattr__(self, k):
        try: return self.__dict__["d"][k]
        except KeyError: raise AttributeError(k)

def load_approval(path):
    p = Path(path)
    if not p.is_file(): raise ApprovalRequired(f"no approval file at {p}: the owner must approve budget and access method first")
    return Approval(json.loads(p.read_text()))

def _ledger(path):
    p = Path(path)
    return [json.loads(l) for l in p.read_text().splitlines() if l.strip()] if p.is_file() else []

def check_can_run(approval, ledger_path, harness=None):
    led = _ledger(ledger_path)
    mr = approval.d.get("max_runs")
    if mr and len(led) >= mr: raise ApprovalRequired("max_runs reached")
    if harness is None or approval.mode_for(harness) == "api_key":
        unobservable = set(approval.d.get("cost_unobservable_harnesses", []))  # owner-declared: cost not reported by the harness; capped by max_runs and a provider-side limit instead
        billed = [r for r in led if r.get("harness") is None or approval.mode_for(r["harness"]) == "api_key"]   # subscription runs do not spend the API budget
        if any(r["usd"] is None and r.get("harness") not in unobservable for r in billed): raise ApprovalRequired("a previous run has unknown cost; cannot verify the spend cap")
        if sum(r["usd"] or 0 for r in billed) + approval.per_run_usd > approval.total_budget_usd:
            raise ApprovalRequired("total budget would be exceeded by one more run")

def record_spend(ledger_path, run_id, usd, harness=None):
    p = Path(ledger_path); p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "a") as f:
        f.write(json.dumps({"run_id": run_id, "usd": usd, "harness": harness, "at": datetime.now(timezone.utc).isoformat(timespec="seconds")}) + "\n")
