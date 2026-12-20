"""Deterministic, editable ranking policy. Heuristic weights, NOT empirically optimized."""
from __future__ import annotations
import numpy as np

RANKING_VERSION = "0.1.0"
WEIGHTS = {"impact": 0.35, "context": 0.25, "novelty": 0.20, "evidence": 0.20}
# Published normalization bounds: impact = clip((value - lo) / (hi - lo), 0, 1)
IMPACT_BOUNDS = {"scoring_run": ("net points", 8, 20), "lead_change": ("previous leader's max lead in prior 5 min", 4, 12),
                 "comeback": ("points cut from max deficit", 8, 22), "player_burst": ("player points in 5 min", 10, 25),
                 "late_pressure": ("1 - margin/6", 0, 1)}
MIN_EVIDENCE_EVENTS = {"scoring_run": 3, "lead_change": 2, "comeback": 3, "player_burst": 3, "late_pressure": 2}
NOVELTY_WINDOW_S, NOVELTY_STEP = 300, 0.25

def _clip(x): return float(min(1.0, max(0.0, x)))

def impact_value(cat, f):
    return {"scoring_run": f.get("net"), "lead_change": f.get("previous_leader_max_lead_last_5min"), "comeback": f.get("points_cut"),
            "player_burst": f.get("player_points"), "late_pressure": None if "margin" not in f else 1 - f["margin"] / 6}.get(cat)

def score_snapshot(cat, snap, novelty):
    f = snap["facts"]; v = impact_value(cat, f); _, lo, hi = IMPACT_BOUNDS[cat]
    if v is None: return None
    impact = _clip((v - lo) / (hi - lo))
    time_part = min(snap["elapsed_s"] / 2880.0, 1.0); close = 1 - min(abs(snap["margin_home"]), 20) / 20
    context = _clip(0.5 * time_part + 0.5 * close)
    n = f["n_scoring_events"]
    if n < MIN_EVIDENCE_EVENTS[cat]: return None  # ineligible: not enough evidence (not a zero score)
    evidence = _clip(n / (MIN_EVIDENCE_EVENTS[cat] + 2))
    total = _clip(WEIGHTS["impact"] * impact + WEIGHTS["context"] * context + WEIGHTS["novelty"] * novelty + WEIGHTS["evidence"] * evidence)
    return {"impact": round(impact, 4), "context": round(context, 4), "novelty": round(novelty, 4), "evidence": round(evidence, 4), "total": round(total, 4)}

def why(cat, sc):
    lab, lo, hi = IMPACT_BOUNDS[cat]
    return (f"Impact {sc['impact']:.2f} ({lab}; scale {lo}-{hi}) x{WEIGHTS['impact']:.2f} · Context {sc['context']:.2f} (game time + closeness) x{WEIGHTS['context']:.2f} · "
            f"Novelty {sc['novelty']:.2f} x{WEIGHTS['novelty']:.2f} · Evidence {sc['evidence']:.2f} x{WEIGHTS['evidence']:.2f} = {sc['total']:.2f}")

def rank_stories(stories):
    """Attach scores to each snapshot. Novelty is fixed at story creation from PRIOR distinct stories only."""
    for i, st in enumerate(stories):
        prior = [o for o in stories[:i] if o["category"] == st["category"] and o["subject"] == st["subject"]
                 and st["created_elapsed_s"] - o["created_elapsed_s"] <= NOVELTY_WINDOW_S and o["created_sequence"] < st["created_sequence"]]
        novelty = _clip(1 - NOVELTY_STEP * min(4, len(prior)))
        for sn in st["snapshots"]:
            sn["scores"] = score_snapshot(st["category"], sn, novelty)
            sn["eligible"] = sn["scores"] is not None
            sn["why"] = why(st["category"], sn["scores"]) if sn["eligible"] else "Ineligible: insufficient evidence"
    return stories

def visible_stories(stories, cursor_seq, limit=None):
    """Feed at a replay cursor: latest eligible snapshot at or before the cursor, ranked. Uses no later data."""
    out = []
    for st in stories:
        snaps = [s for s in st["snapshots"] if s["as_of_sequence"] <= cursor_seq and s["eligible"]]
        if snaps: out.append((st, snaps[-1]))
    out.sort(key=lambda t: (-t[1]["scores"]["total"], t[0]["created_sequence"], t[0]["story_id"]))
    return out[:limit] if limit else out
