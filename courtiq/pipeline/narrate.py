"""Deterministic template narration + independent verification. All numbers come from typed facts."""
from __future__ import annotations
import re

NARRATION_METHOD = "template"; NARRATION_VERSION = "0.1.0"

def fmt_clock(period, rem):
    lab = f"Q{period}" if period <= 4 else f"OT{period - 4}"
    return f"{lab} {int(rem // 60)}:{int(rem % 60):02d}"
def fmt_dur(s): return f"{int(s // 60)}:{int(s % 60):02d}"
def _lead(a, b, sa, sb): return f"tied {sa}-{sb}" if sa == sb else (f"{a} lead {sa}-{sb}" if sa > sb else f"{b} lead {sb}-{sa}")

def render(cat, snap):
    f = snap["facts"]; at = fmt_clock(snap["period"], snap["clock_remaining_s"])
    if cat == "scoring_run":
        start = fmt_clock(f["start_period"], f["start_clock_remaining_s"])
        run = f"{f['team_points']}-{f['opp_points']}"
        head = (f"{f['team']} have scored {f['team_points']} straight points" if f["unanswered"] else f"{f['team']} on a {run} run against {f['opponent']}")
        body = (f"{f['team']} have outscored {f['opponent']} {run} between {start} and {at} ({fmt_dur(f['duration_s'])} of game time), "
                f"moving from {f['team_score_before']}-{f['opp_score_before']} to {f['team_score_after']}-{f['opp_score_after']} ({f['team']} first).")
        studio = (body + f" Over that stretch {f['team']} shot {f['team_fgm']}/{f['team_fga']} from the field and {f['opponent']} {f['opp_fgm']}/{f['opp_fga']}. "
                  "Free throws are excluded from those field-goal counts.")
    elif cat == "lead_change":
        head = f"{f['new_leader']} take the lead, {f['score_new_leader']}-{f['score_previous_leader']}"
        body = (f"{f['new_leader']} go ahead of {f['previous_leader']} {f['score_new_leader']}-{f['score_previous_leader']} at {at}. "
                f"It is lead change number {f['lead_change_number']} of the game; {f['previous_leader']} had led by as many as {f['previous_leader_max_lead_last_5min']} in the preceding five minutes.")
        studio = body + " Lead changes count switches between nonzero leaders; ties do not reset the count."
    elif cat == "comeback":
        dl = fmt_clock(f["deficit_period"], f["deficit_clock_remaining_s"])
        if f["status"] == "trailing":
            head = f"{f['team']} have cut a {f['max_deficit']}-point deficit to {f['current_deficit']}"
            body = f"{f['team']} trailed {f['opponent']} by {f['max_deficit']} at {dl} and now trail {f['team_score_after']}-{f['opp_score_after']} at {at}, cutting {f['points_cut']} points. They have not yet tied or led."
        else:
            word = "tied" if f["status"] == "tied" else "taken the lead after"
            head = f"{f['team']} have erased a {f['max_deficit']}-point deficit" if f["status"] == "tied" else f"{f['team']} lead after trailing by {f['max_deficit']}"
            body = f"{f['team']} trailed {f['opponent']} by {f['max_deficit']} at {dl}; at {at} the score is {f['team_score_after']}-{f['opp_score_after']}."
        studio = body + " This describes the score path only; it makes no prediction about the final result."
    elif cat == "player_burst":
        head = f"{f['player']} has {f['player_points']} of {f['team']}'s last {f['team_points_in_window']} points"
        body = (f"{f['player']} ({f['team']}) has scored {f['player_points']} of his team's {f['team_points_in_window']} points since {fmt_clock(f['start_period'], f['start_clock_remaining_s'])} "
                f"(through {at}).")
        studio = body + f" In that span: {f['fgm']}/{f['fga']} FG ({f['tpm']} three-pointers), {f['ftm']}/{f['fta']} FT."
    else:
        ot = "in overtime" if f["overtime"] else "late in regulation"
        head = f"{f['home']}-{f['away']} {ot}: " + (f"tied {f['home_score']}-{f['away_score']}" if f["margin"] == 0 else f"{f['leader']} up {f['margin']}")
        body = f"{f['home']} {f['home_score']}, {f['away']} {f['away_score']} at {at}: {_lead(f['home'], f['away'], f['home_score'], f['away_score'])}."
        studio = body + " Margin is five points or fewer in the final five minutes of regulation or in overtime."
    # on-air: one or two sentences, shorter
    on_air = body.split(" Over that")[0]
    return {"headline": head, "on_air": on_air, "studio_note": studio, "method": NARRATION_METHOD, "version": NARRATION_VERSION}

def narrate(stories):
    for st in stories:
        for sn in st["snapshots"]:
            if sn["eligible"]: sn["copy"] = render(st["category"], sn)
    return stories

def verify_snapshot(cat, snap, ev_by_id, teams):
    """Independent recomputation from the evidence events only. Returns list of failure strings."""
    f = snap["facts"]; bad = []
    ids = snap["evidence_event_ids"]
    if not ids or any(i not in ev_by_id for i in ids): return ["evidence ids missing"]
    E = [ev_by_id[i] for i in ids]
    if any(e["sequence"] > snap["as_of_sequence"] for e in E): bad.append("evidence after as-of")
    side = lambda e: "h" if e["team_id"] == teams["home_team_id"] else "a"
    abbr = lambda s: teams["home_abbr"] if s == "h" else teams["away_abbr"]
    if cat == "scoring_run":
        tp = sum(int(e["points"]) for e in E if abbr(side(e)) == f["team"]); op = sum(int(e["points"]) for e in E if abbr(side(e)) != f["team"])
        if (tp, op) != (f["team_points"], f["opp_points"]): bad.append(f"points {tp}-{op} != {f['team_points']}-{f['opp_points']}")
        if f["unanswered"] != (op == 0): bad.append("unanswered flag")
        last = E[-1]; sa = last["home_score_after"] if f["team"] == teams["home_abbr"] else last["away_score_after"]
        if sa != f["team_score_after"]: bad.append("end score")
        if f["net"] != tp - op: bad.append("net")
        if E[0]["elapsed_s"] > snap["elapsed_s"] or snap["elapsed_s"] - E[0]["elapsed_s"] > 180 + 1e-6: bad.append("run longer than 180s")
    elif cat == "player_burst":
        pp = sum(int(e["points"]) for e in E if e["player_id"] == f["player_id"])
        if pp != f["player_points"]: bad.append(f"player pts {pp}")
    elif cat == "comeback":
        sgn = 1 if f["team"] == teams["home_abbr"] else -1
        first = E[0]; m0 = sgn * (first["home_score_after"] - first["away_score_after"]); m1 = sgn * (E[-1]["home_score_after"] - E[-1]["away_score_after"])
        if -m0 != f["max_deficit"] or -m1 != f["current_deficit"]: bad.append(f"deficits {-m0}/{-m1}")
    elif cat == "lead_change":
        last = E[-1]; m = last["home_score_after"] - last["away_score_after"]
        newl = teams["home_abbr"] if m > 0 else teams["away_abbr"]
        if newl != f["new_leader"] or abs(m) != f["lead_after"]: bad.append("lead state")
    elif cat == "late_pressure":
        last = E[-1]
        if (last["home_score_after"], last["away_score_after"]) != (f["home_score"], f["away_score"]): bad.append("score")
    # copy must contain the key numbers; no 'straight'/'unanswered' wording unless opp == 0
    txt = " ".join(str(v) for k, v in snap.get("copy", {}).items() if k in ("headline", "on_air", "studio_note"))
    if cat == "scoring_run" and ("straight" in txt or "unanswered" in txt) and f["opp_points"] != 0: bad.append("unsupported 'unanswered'")
    nums = set(re.findall(r"\d+", txt))
    key = {"scoring_run": ["team_points", "opp_points"], "comeback": ["max_deficit"], "player_burst": ["player_points"], "lead_change": ["lead_change_number"], "late_pressure": ["home_score", "away_score"]}[cat]
    for k in key:
        if str(f[k]) not in nums: bad.append(f"copy missing {k}")
    return bad

def verify_all(stories, ev, teams):
    ev_by_id = {r["event_id"]: r for r in ev.to_dict("records")}
    res = {"checked": 0, "failed": 0, "failures": []}
    for st in stories:
        for sn in st["snapshots"]:
            if not sn["eligible"]: continue
            bad = verify_snapshot(st["category"], sn, ev_by_id, teams)
            sn["verification"] = {"status": "verified" if not bad else "failed", "failures": bad}
            res["checked"] += 1
            if bad: res["failed"] += 1; res["failures"].append((st["story_id"], sn["as_of_sequence"], bad))
    return res
