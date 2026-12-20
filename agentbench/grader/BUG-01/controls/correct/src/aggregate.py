def summarize(rows, key="group", value="value"):
    out = {}
    for row in rows:
        g = row[key]
        s = out.setdefault(g, {"count": 0, "total": 0, "mean": None})
        v = row.get(value)
        if v is None:
            continue
        s["count"] += 1
        s["total"] += v
    for s in out.values():
        s["mean"] = round(s["total"] / s["count"], 2) if s["count"] else None
    return {g: out[g] for g in sorted(out)}
