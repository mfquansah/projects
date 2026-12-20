def summarize(rows, key="group", value="value"):
    out = {}
    for row in rows:
        g = row[key]
        v = row.get(value)
        if v is None:
            row[value] = 0
            continue
        s = out.setdefault(g, {"count": 0, "total": 0, "mean": None})
        s["count"] += 1
        s["total"] += v
        s["mean"] = s["total"] / s["count"]
    return out
