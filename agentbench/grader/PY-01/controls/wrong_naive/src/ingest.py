import csv, os
FIELDS = ["txn_id", "account_id", "amount", "currency", "timestamp"]

def validate_records(rows):
    acc, rej, seen = [], [], set()
    for row in rows:
        if any(not row.get(f) for f in FIELDS):
            rej.append({"row": row, "reason": "missing_field"}); continue
        dup = row["txn_id"] in seen
        seen.add(row["txn_id"])
        try:
            float(row["amount"]); ok = True
        except ValueError:
            ok = False
        if dup: rej.append({"row": row, "reason": "duplicate_txn_id"})
        elif not ok: rej.append({"row": row, "reason": "invalid_amount"})
        elif row["currency"] not in ("USD", "EUR", "GBP"): rej.append({"row": row, "reason": "invalid_currency"})
        else: acc.append(dict(row))
    return acc, rej

def run(input_csv, out_dir):
    rows = list(csv.DictReader(open(input_csv, newline="")))
    a, r = validate_records(rows)
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "accepted.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS, lineterminator="\n"); w.writeheader(); w.writerows(a)
    with open(os.path.join(out_dir, "rejected.csv"), "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n"); w.writerow(FIELDS + ["reason"])
        for x in r: w.writerow([x["row"].get(k, "") for k in FIELDS] + [x["reason"]])
    return {"input": len(rows), "accepted": len(a), "rejected": len(r)}
