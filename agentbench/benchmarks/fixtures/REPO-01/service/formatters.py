import json


def _round_money(x):
    return round(x, 2)


def to_json(result):
    out = dict(result)
    out["value"] = _round_money(out["value"])
    return json.dumps(out, sort_keys=True)
