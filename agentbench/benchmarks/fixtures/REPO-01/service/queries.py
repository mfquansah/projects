import csv
import datetime
import os

from . import config


def _load_rows():
    path = os.path.join(os.path.dirname(__file__), config.DATA_FILE)
    with open(path, newline="") as f:
        return list(csv.DictReader(f))


def _in_window(row, days, today):
    placed = datetime.date.fromisoformat(row["order_date"])
    return 0 <= (today - placed).days < days


def run_metric(metric, days, today=None):
    today = today or datetime.date.today()
    rows = [r for r in _load_rows() if _in_window(r, days, today)]
    amounts = [float(r["amount"]) for r in rows]
    if metric == "orders":
        value = len(amounts)
    elif metric == "revenue":
        value = sum(amounts)
    else:
        value = sum(amounts) / len(amounts) if amounts else 0.0
    return {"metric": metric, "days": days, "value": value}
