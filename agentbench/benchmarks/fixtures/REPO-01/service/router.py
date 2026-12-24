from urllib.parse import parse_qs

from . import config


def parse_request(raw_query):
    qs = parse_qs(raw_query)
    metric = qs.get("metric", [""])[0]
    if metric not in config.ALLOWED_METRICS:
        raise ValueError(f"unknown metric: {metric!r}")
    days = int(qs.get("days", [config.DEFAULT_WINDOW_DAYS])[0])
    return {"metric": metric, "days": days}
