"""Causal story detectors (v1). Every detector receives ONLY the event prefix up to the as-of event,
plus static team identity (never final scores). Snapshots of a continuing story are merged into one
evolving story; later snapshots never alter earlier ones."""
from __future__ import annotations
import numpy as np
import pandas as pd

DETECTOR_VERSION = "0.1.0"
RUN_WINDOW_S, RUN_MIN_NET = 180, 8
COMEBACK_MIN_DEFICIT, COMEBACK_MIN_CUT, COMEBACK_STOP_LEAD = 10, 8, 2
BURST_WINDOW_S, BURST_MIN_PTS, BURST_MIN_SHARE = 300, 10, 0.5
LATE_REMAINING_S, LATE_MAX_MARGIN = 300, 5
LC_LOOKBACK_S, LC_MIN_PREV_LEAD = 300, 4

def _scoring(pre: pd.DataFrame, teams: dict) -> pd.DataFrame:
    s = pre[pre.points.fillna(0) > 0].copy()
    s["side"] = np.where(s.team_id == teams["home_team_id"], "h", "a")
    s["pts"] = s.points.astype(int)
    s["h_before"] = s.home_score_after - np.where(s.side == "h", s.pts, 0)
    s["a_before"] = s.away_score_after - np.where(s.side == "a", s.pts, 0)
    return s

def _abbr(side, teams): return teams["home_abbr"] if side == "h" else teams["away_abbr"]
def _other(side): return "a" if side == "h" else "h"

def _fg_split(pre, first_seq, last_seq, team_id):
    w = pre[(pre.sequence >= first_seq) & (pre.sequence <= last_seq) & pre.event_type.isin(["2pt", "3pt"]) & (pre.team_id == team_id)]
    return int((w.shot_result == "made").sum()), int(len(w))

def _snap(pre, last, category, subject, start_seq, facts, evidence_ids):
    return {"category": category, "subject": subject, "as_of_sequence": int(last.sequence), "start_sequence": int(start_seq),
            "period": int(last.period), "clock_remaining_s": float(last.clock_remaining_s), "elapsed_s": float(last.elapsed_s),
            "margin_home": int(last.home_score_after - last.away_score_after),
            "facts": facts, "evidence_event_ids": evidence_ids}

def detect_run(pre, S, teams):
    last = S.iloc[-1]; side = last.side
    w = S[S.elapsed_s >= last.elapsed_s - RUN_WINDOW_S]
    best = None
    for k in range(len(w)):
        sub = w.iloc[k:]
        if sub.iloc[0].side != side: continue
        tp = int(sub.pts[sub.side == side].sum()); op = int(sub.pts[sub.side != side].sum()); net = tp - op
        if best is None or net >= best[0]: best = (net, k, tp, op)
    if best is None or best[0] < RUN_MIN_NET: return None
    net, k, tp, op = best; sub = w.iloc[k:]; first = sub.iloc[0]
    tid = last.team_id; oid = teams["away_team_id"] if side == "h" else teams["home_team_id"]
    fm, fa = _fg_split(pre, first.sequence, last.sequence, tid); om, oa = _fg_split(pre, first.sequence, last.sequence, oid)
    sb, ob = (first.h_before, first.a_before) if side == "h" else (first.a_before, first.h_before)
    se, oe = (last.home_score_after, last.away_score_after) if side == "h" else (last.away_score_after, last.home_score_after)
    facts = {"team": _abbr(side, teams), "opponent": _abbr(_other(side), teams), "team_points": tp, "opp_points": op, "net": net,
             "unanswered": op == 0, "duration_s": float(last.elapsed_s - first.elapsed_s), "start_period": int(first.period),
             "start_clock_remaining_s": float(first.clock_remaining_s), "team_score_before": int(sb), "opp_score_before": int(ob),
             "team_score_after": int(se), "opp_score_after": int(oe), "team_fgm": fm, "team_fga": fa, "opp_fgm": om, "opp_fga": oa,
             "n_scoring_events": int(len(sub))}
    return _snap(pre, last, "scoring_run", facts["team"], first.sequence, facts, list(sub.event_id))

def detect_lead_change(pre, S, teams):
    last = S.iloc[-1]
    sign = np.sign((S.home_score_after - S.away_score_after).to_numpy())
    prev = sign[:-1]; nz = prev[prev != 0]
    prev_leader = nz[-1] if len(nz) else 0
    if sign[-1] == 0 or prev_leader == 0 or sign[-1] == prev_leader: return None
    seqs = sign[sign != 0]; n_changes = int((seqs[1:] != seqs[:-1]).sum())
    new_side = "h" if sign[-1] > 0 else "a"
    w = S[S.elapsed_s >= last.elapsed_s - LC_LOOKBACK_S]
    prev_lead = int(max(0, (-(w.home_score_after - w.away_score_after) * sign[-1]).max()))
    if prev_lead < LC_MIN_PREV_LEAD: return None
    facts = {"new_leader": _abbr(new_side, teams), "previous_leader": _abbr(_other(new_side), teams), "lead_after": int(abs(last.home_score_after - last.away_score_after)),
             "score_new_leader": int(last.home_score_after if new_side == "h" else last.away_score_after),
             "score_previous_leader": int(last.away_score_after if new_side == "h" else last.home_score_after),
             "lead_change_number": n_changes, "previous_leader_max_lead_last_5min": prev_lead, "n_scoring_events": int(len(w))}
    return _snap(pre, last, "lead_change", facts["new_leader"], last.sequence, facts, list(w.event_id))

def detect_comeback(pre, S, teams):
    last = S.iloc[-1]; side = last.side
    m = (S.home_score_after - S.away_score_after) * (1 if side == "h" else -1)
    D = int(-m.min())
    if D < COMEBACK_MIN_DEFICIT: return None
    cur = int(-m.iloc[-1]); cut = D - cur
    if cut < COMEBACK_MIN_CUT or cur < -COMEBACK_STOP_LEAD: return None
    idx = np.where(m.to_numpy() == -D)[0][-1]; first = S.iloc[idx]
    sub = S.iloc[idx:]
    status = "trailing" if cur > 0 else ("tied" if cur == 0 else "leading")
    facts = {"team": _abbr(side, teams), "opponent": _abbr(_other(side), teams), "max_deficit": D, "deficit_period": int(first.period),
             "deficit_clock_remaining_s": float(first.clock_remaining_s), "current_deficit": cur, "points_cut": cut, "status": status,
             "elapsed_since_max_deficit_s": float(last.elapsed_s - first.elapsed_s),
             "team_score_after": int(last.home_score_after if side == "h" else last.away_score_after),
             "opp_score_after": int(last.away_score_after if side == "h" else last.home_score_after), "n_scoring_events": int(len(sub))}
    return _snap(pre, last, "comeback", facts["team"], first.sequence, facts, list(sub.event_id))

def detect_player_burst(pre, S, teams):
    last = S.iloc[-1]
    if pd.isna(last.player_id): return None
    w = S[(S.elapsed_s >= last.elapsed_s - BURST_WINDOW_S)]
    mine = w[w.player_id == last.player_id]
    P = int(mine.pts.sum()); T = int(w.pts[w.team_id == last.team_id].sum())
    if P < BURST_MIN_PTS or P / T < BURST_MIN_SHARE: return None
    first = mine.iloc[0]
    win = pre[(pre.sequence >= first.sequence) & (pre.player_id == last.player_id)]
    fg = win[win.event_type.isin(["2pt", "3pt"])]; ft = win[win.event_type == "freethrow"]
    facts = {"player_id": int(last.player_id), "player": str(last.player_name), "team": _abbr(last.side, teams), "player_points": P, "team_points_in_window": T,
             "share": round(P / T, 3), "fgm": int((fg.shot_result == "made").sum()), "fga": int(len(fg)), "ftm": int((ft.shot_result == "made").sum()), "fta": int(len(ft)),
             "tpm": int(((fg.event_type == "3pt") & (fg.shot_result == "made")).sum()), "duration_s": float(last.elapsed_s - first.elapsed_s),
             "start_period": int(first.period), "start_clock_remaining_s": float(first.clock_remaining_s), "n_scoring_events": int(len(mine))}
    return _snap(pre, last, "player_burst", str(last.player_id), first.sequence, facts, list(mine.event_id))

def detect_late_pressure(pre, S, teams):
    last = S.iloc[-1]
    if last.period < 4: return None
    if last.period == 4 and last.clock_remaining_s > LATE_REMAINING_S: return None
    margin = int(last.home_score_after - last.away_score_after)
    if abs(margin) > LATE_MAX_MARGIN: return None
    leader = "tied" if margin == 0 else _abbr("h" if margin > 0 else "a", teams)
    w = S[(S.period == last.period) & (S.elapsed_s >= last.elapsed_s - LATE_REMAINING_S)]
    facts = {"period": int(last.period), "margin": abs(margin), "leader": leader, "home": teams["home_abbr"], "away": teams["away_abbr"],
             "home_score": int(last.home_score_after), "away_score": int(last.away_score_after), "overtime": bool(last.period > 4), "n_scoring_events": int(len(w))}
    return _snap(pre, last, "late_pressure", f"P{int(last.period)}", w.iloc[0].sequence, facts, list(w.event_id))

DETECTORS = [detect_run, detect_lead_change, detect_comeback, detect_player_burst, detect_late_pressure]

def _same_story(cat, st, snap):
    lastsnap = st["snapshots"][-1]
    if cat == "lead_change": return False
    if cat == "comeback": return st["start_sequence"] == snap["start_sequence"]
    return st["subject"] == snap["subject"] and snap["start_sequence"] <= lastsnap["as_of_sequence"] if cat != "late_pressure" else st["subject"] == snap["subject"]

def detect_all(ev: pd.DataFrame, teams: dict) -> list[dict]:
    """Walk scoring events in order; at each, run detectors on the prefix only; merge continuing stories."""
    stories: list[dict] = []
    for pos in np.where(ev.points.fillna(0).to_numpy() > 0)[0]:
        pre = ev.iloc[: pos + 1]; S = _scoring(pre, teams)
        for det in DETECTORS:
            snap = det(pre, S, teams)
            if snap is None: continue
            cat = snap["category"]
            match = next((st for st in reversed(stories) if st["category"] == cat and _same_story(cat, st, snap)), None)
            if match is None:
                match = {"story_id": f"{ev.game_id.iloc[0]}-{cat}-{snap['subject']}-{snap['as_of_sequence']}", "game_id": int(ev.game_id.iloc[0]),
                         "category": cat, "subject": snap["subject"], "created_sequence": snap["as_of_sequence"],
                         "created_elapsed_s": snap["elapsed_s"], "start_sequence": snap["start_sequence"], "snapshots": []}
                stories.append(match)
            match["snapshots"].append(snap)
    return stories
