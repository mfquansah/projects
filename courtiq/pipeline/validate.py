"""Validation checks for a normalized game. Each check -> dict(name, severity, passed, detail).
severity 'hard' failures block publication as a verified game; 'warn' disables dependent features."""
from __future__ import annotations
import numpy as np
import pandas as pd
from .normalize import period_length

def _c(name, severity, passed, detail):
    return {"name": name, "severity": severity, "passed": bool(passed), "detail": detail}

def validate_events(ev: pd.DataFrame, meta: dict, raw: pd.DataFrame) -> list[dict]:
    out = []
    out.append(_c("unique_event_ids", "hard", ev.event_id.is_unique, f"{len(ev)} events"))
    out.append(_c("sequence_contiguous", "hard", (ev.sequence.diff().dropna() == 1).all(), "sequence 0..n-1"))
    # Period monotonic and clock non-increasing within period.
    out.append(_c("period_monotonic", "hard", (ev.period.diff().dropna() >= 0).all(), f"periods 1..{meta['periods']}"))
    bad = 0
    for _, g in ev.groupby("period"):
        bad += int((g.clock_remaining_s.diff().dropna() > 1e-9).sum())
    out.append(_c("clock_nonincreasing_within_period", "hard", bad == 0, f"{bad} violations"))
    rng = ev.clock_remaining_s.between(0, ev.period.map(period_length))
    out.append(_c("clock_in_range_incl_overtime", "hard", rng.all(), f"{int((~rng).sum())} out of range"))
    # Ordering by elapsed_s is non-decreasing -> consistent with sequence.
    out.append(_c("elapsed_monotonic_with_sequence", "hard", (ev.elapsed_s.diff().dropna() >= -1e-9).all(), ""))
    # Score state: never decreases; changes only on made shots; delta == points; exactly one side moves.
    dh = ev.home_score_after.diff().fillna(ev.home_score_after.iloc[0]); da = ev.away_score_after.diff().fillna(ev.away_score_after.iloc[0])
    out.append(_c("scores_nondecreasing", "hard", (dh >= 0).all() and (da >= 0).all(), ""))
    moved = (dh != 0) | (da != 0)
    both = (dh != 0) & (da != 0)
    out.append(_c("single_side_moves_per_event", "hard", not both.any(), f"{int(both.sum())} events move both sides"))
    pts = ev.points.fillna(0)
    sc_delta = dh + da
    mism = ev[(sc_delta != pts)]
    out.append(_c("score_delta_equals_points_on_every_event", "hard", mism.empty,
                  f"{len(mism)} mismatches" + ("" if mism.empty else f"; first: {mism.event_id.iloc[0]}")))
    # Scoring side matches team on the event.
    hid, aid = meta["home_team_id"], meta["away_team_id"]
    tid = ev.team_id.fillna(-1).astype(int)
    side_ok = True; n_side = 0
    for i in ev.index[moved]:
        t = tid[i]
        exp = "h" if t == hid else "a" if t == aid else None
        got = "h" if dh[i] > 0 else "a"
        n_side += 1; side_ok &= (exp == got)
    out.append(_c("scoring_team_matches_score_side", "hard", side_ok and hid is not None and aid is not None, f"{n_side} scoring events"))
    # Running score recomputed from made shots equals source score at every event.
    run_h = np.cumsum(np.where(tid == hid, pts, 0)); run_a = np.cumsum(np.where(tid == aid, pts, 0))
    out.append(_c("recomputed_score_equals_source_score", "hard",
                  (run_h == ev.home_score_after).all() and (run_a == ev.away_score_after).all(), "cumulative from made FG/FT"))
    # Final events.
    last = ev.iloc[-1]
    out.append(_c("game_end_marker_present", "hard", (ev.event_type == "game").any() and last.event_type == "game", f"last={last.event_type}"))
    # Coordinates.
    sh = ev[ev.x.notna()]
    out.append(_c("coords_only_on_field_goals", "hard", ev[ev.event_type.isin(["2pt","3pt"]) == False].x.isna().all(), ""))
    # (0,0) is the rim and legitimately occurs (dunks/layups). It is only suspicious when the source's own
    # shotDistance says the shot was far from the rim -> evidence a missing value was coerced to zero.
    z = raw[["actionNumber", "shotDistance"]].merge(sh[["source_action_number", "x", "y"]], left_on="actionNumber", right_on="source_action_number")
    z = z[(z.x == 0) & (z.y == 0)]
    far = z[(z.shotDistance.isna()) | (z.shotDistance > 1.5)]
    out.append(_c("zero_zero_coords_consistent_with_rim", "warn", far.empty, f"{len(z)} shots at (0,0), {len(far)} inconsistent with source shotDistance"))
    ext = sh.x.between(-250, 250) & sh.y.between(-52.5, 940)
    out.append(_c("coords_within_court_extents", "warn", ext.all() if len(sh) else False,
                  f"{len(sh)} located shots; {int((~ext).sum())} outside x[-250,250] y[-52.5,940] (tenths ft)"))
    # Empirical unit check: legacy coord distance (tenths ft) vs source shotDistance (feet).
    r = raw[["actionNumber", "shotDistance"]].merge(ev[["source_action_number", "x", "y"]], left_on="actionNumber", right_on="source_action_number")
    r = r[r.x.notna() & r.shotDistance.notna()]
    if len(r):
        calc = np.hypot(r.x, r.y) / 10.0
        err = (calc - r.shotDistance).abs()
        out.append(_c("coord_units_vs_shotDistance_feet", "warn", float(np.nanpercentile(err, 95)) <= 1.5,
                      f"n={len(r)} median abs err {float(err.median()):.2f} ft, p95 {float(np.nanpercentile(err,95)):.2f} ft"))
    return out

def cross_check(ev: pd.DataFrame, meta: dict, nbastats: pd.DataFrame, shots: pd.DataFrame) -> list[dict]:
    out = []
    # stats.nba.com final score string (SCORE is 'visitor - home' in that feed; verified here, not assumed).
    s = nbastats[nbastats.SCORE.notna()].sort_values("EVENTNUM") if len(nbastats) else nbastats
    if len(s):
        a, h = [int(x) for x in str(s.SCORE.iloc[-1]).replace(" ", "").split("-")]
        ok_vh = (a, h) == (meta["final_away_score_source"], meta["final_home_score_source"])
        ok_hv = (h, a) == (meta["final_away_score_source"], meta["final_home_score_source"])
        out.append(_c("final_score_matches_stats_nba_feed", "hard", ok_vh,
                      f"stats feed last SCORE '{s.SCORE.iloc[-1]}' (visitor-home) vs cdn {meta['final_away_score_source']}-{meta['final_home_score_source']}"
                      + ("" if ok_vh or not ok_hv else " [order differs: feed is home-visitor]")))
        n_ev = len(nbastats)
        out.append(_c("stats_feed_event_count_info", "info", True, f"stats feed rows={n_ev} vs cdn rows={len(ev)} (feeds differ in granularity)"))
    else:
        out.append(_c("final_score_matches_stats_nba_feed", "hard", False, "no stats feed rows"))
    # shotdetail: home/away tricodes and FG counts / coordinates.
    if len(shots):
        htm, vtm = shots.HTM.iloc[0], shots.VTM.iloc[0]
        out.append(_c("home_away_matches_shotdetail_HTM_VTM", "hard", (htm, vtm) == (meta["home_abbr"], meta["away_abbr"]), f"shotdetail {htm}(H) v {vtm}(A); inferred {meta['home_abbr']}(H) v {meta['away_abbr']}(A)"))
        fg = ev[ev.event_type.isin(["2pt", "3pt"])]
        out.append(_c("fga_count_matches_shotdetail", "warn", len(fg) == len(shots), f"cdn FGA={len(fg)} shotdetail={len(shots)}"))
        out.append(_c("fgm_count_matches_shotdetail", "warn", int((fg.shot_result == 'made').sum()) == int(shots.SHOT_MADE_FLAG.sum()), f"cdn FGM={int((fg.shot_result=='made').sum())} shotdetail={int(shots.SHOT_MADE_FLAG.sum())}"))
        j = fg.merge(shots, left_on="source_action_number", right_on="GAME_EVENT_ID", how="inner")
        j = j[j.x.notna()]
        agree = ((j.x == j.LOC_X) & (j.y == j.LOC_Y)).mean() if len(j) else float("nan")
        out.append(_c("coords_agree_with_shotdetail", "warn", len(j) > 0 and agree >= 0.99, f"{len(j)} joined on event id; exact agreement {agree:.3f}"))
    else:
        out.append(_c("shotdetail_available", "warn", False, "no shotdetail rows"))
    return out


def count_crosscheck(ev: pd.DataFrame, nbastats: pd.DataFrame) -> list[dict]:
    """Rebound/turnover event counts vs the stats.nba.com feed (EVENTMSGTYPE 4=rebound, 5=turnover)."""
    out = []
    for et, code, label in (("rebound", 4, "rebounds"), ("turnover", 5, "turnovers")):
        a = int((ev.event_type == et).sum()); b = int((nbastats.EVENTMSGTYPE == code).sum())
        out.append(_c(f"{label}_count_matches_stats_feed", "warn", a == b, f"cdn {a} vs stats feed {b}"))
    return out
