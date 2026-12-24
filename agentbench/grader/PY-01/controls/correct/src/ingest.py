import csv, os, re
from datetime import datetime
from decimal import Decimal

FIELDS = ["txn_id", "account_id", "amount", "currency", "timestamp"]
_AMT = re.compile(r"^\d+(\.\d{1,2})?$")
_TS = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")


def _s(v):
    return "" if v is None else str(v).strip()


def validate_records(rows):
    accepted, rejected, seen = [], [], set()
    for row in rows:
        v = {f: _s(row.get(f)) for f in FIELDS}
        reason = None
        if any(not v[f] for f in FIELDS):
            reason = "missing_field"
        elif not _AMT.match(v["amount"]) or Decimal(v["amount"]) <= 0:
            reason = "invalid_amount"
        elif v["currency"] not in ("USD", "EUR", "GBP"):
            reason = "invalid_currency"
        elif not _ts_ok(v["timestamp"]):
            reason = "invalid_timestamp"
        elif v["txn_id"] in seen:
            reason = "duplicate_txn_id"
        if reason:
            rejected.append({"row": row, "reason": reason})
        else:
            seen.add(v["txn_id"])
            v["amount"] = f"{Decimal(v['amount']):.2f}"
            accepted.append(v)
    return accepted, rejected


def _ts_ok(s):
    if not _TS.match(s):
        return False
    try:
        datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ")
        return True
    except ValueError:
        return False


def run(input_csv, out_dir):
    with open(input_csv, newline="") as f:
        rows = list(csv.DictReader(f))
    accepted, rejected = validate_records(rows)
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "accepted.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS, lineterminator="\n"); w.writeheader(); w.writerows(accepted)
    with open(os.path.join(out_dir, "rejected.csv"), "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n"); w.writerow(FIELDS + ["reason"])
        for r in rejected:
            w.writerow([_s_raw(r["row"].get(k)) for k in FIELDS] + [r["reason"]])
    return {"input": len(rows), "accepted": len(accepted), "rejected": len(rejected)}


def _s_raw(v):
    return "" if v is None else v
