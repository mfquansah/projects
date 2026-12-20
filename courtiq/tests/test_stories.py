"""Known-answer + no-lookahead tests. Fixtures are SYNTHETIC (development testing only)."""
import copy, os, random, pandas as pd, pytest
from pipeline.normalize import normalize_game
from pipeline.build_game import build_stories, teams_of
from pipeline.detect_stories import detect_all
from pipeline.rank_stories import rank_stories, visible_stories
from pipeline.narrate import narrate, verify_all, verify_snapshot

def make_raw(plays, ot=False):
    """plays: (period, remaining_s, 'A'|'B', pts). A is home (team 10), B away (20)."""
    rows, n, h, a = [], 0, 0, 0
    def add(**k):
        nonlocal n; n += 1
        base = dict(gameId=1, actionNumber=n, orderNumber=n * 10, period=1, clock="PT12M00.00S", actionType="period", subType="start", teamId=None,
                    teamTricode=None, personId=0, playerNameI=None, shotResult=None, scoreHome=h, scoreAway=a, xLegacy=None, yLegacy=None, possession=0, edited="x", shotDistance=None)
        base.update(k); rows.append(base)
    add()
    for i, (p, rem, t, pts) in enumerate(plays):
        if t == "A": h += pts
        else: a += pts
        typ = {1: "freethrow", 2: "2pt", 3: "3pt"}[pts]
        add(period=p, clock=f"PT{int(rem//60):02d}M{rem%60:05.2f}S", actionType=typ, subType="x", teamId=10 if t == "A" else 20,
            teamTricode="AAA" if t == "A" else "BBB", personId=(7 if t == "A" else 8) + (i % 2) * 10, playerNameI="P. Name", shotResult="Made")
    add(period=max(p for p, *_ in plays), clock="PT00M00.00S", actionType="game", subType="end")
    return pd.DataFrame(rows)

def run_pipeline(plays):
    ev, meta = normalize_game(make_raw(plays)); t = teams_of(meta); st = build_stories(ev, t); return ev, t, st

def feed_cats(st): return [s["category"] for s in st]

def test_unanswered_run_is_flagged_only_when_opponent_has_zero():
    plays = [(1, 600 - 20 * i, "A", 2) for i in range(5)]  # 10-0
    ev, t, st = run_pipeline(plays)
    run = [s for s in st if s["category"] == "scoring_run"][0]["snapshots"][-1]
    assert (run["facts"]["team_points"], run["facts"]["opp_points"], run["facts"]["unanswered"]) == (10, 0, True)
    assert "straight" in run["copy"]["headline"]
    plays2 = plays[:3] + [(1, 530, "B", 2)] + plays[3:]  # 10-2, answered once
    _, _, st2 = run_pipeline(plays2)
    r2 = [s for s in st2 if s["category"] == "scoring_run"][0]["snapshots"][-1]
    assert (r2["facts"]["team_points"], r2["facts"]["opp_points"], r2["facts"]["unanswered"]) == (10, 2, False)
    assert "straight" not in r2["copy"]["headline"] and "unanswered" not in r2["copy"]["studio_note"]

def test_run_window_is_bounded_to_180s():
    plays = [(1, 700 - 50 * i, "A", 2) for i in range(5)]  # +2 every 50s: 4 baskets span 150s, 5 span 200s
    _, _, st = run_pipeline(plays)
    for s in st:
        for sn in s["snapshots"]:
            if s["category"] == "scoring_run" and sn["eligible"]: assert sn["facts"]["duration_s"] <= 180

def test_lead_change_tie_handling():
    # A builds 6-0, B ties 6-6 then A re-leads (no change), B ties again then B leads -> exactly one change
    plays = [(1, 700, "A", 3), (1, 690, "A", 3), (1, 680, "B", 3), (1, 670, "B", 3), (1, 660, "A", 2), (1, 650, "B", 2), (1, 640, "B", 2)]
    ev, t, st = run_pipeline(plays)
    lc = [s for s in st if s["category"] == "lead_change"]
    assert len(lc) == 1 and lc[0]["snapshots"][0]["facts"]["lead_change_number"] == 1 and lc[0]["snapshots"][0]["facts"]["new_leader"] == "BBB"

def test_initial_lead_is_not_a_lead_change():
    _, _, st = run_pipeline([(1, 700, "A", 2), (1, 690, "A", 2)])
    assert "lead_change" not in feed_cats(st)

def test_comeback_not_called_complete_while_trailing():
    plays = [(1, 700 - 10 * i, "B", 2) for i in range(6)] + [(2, 700 - 10 * i, "A", 2) for i in range(5)]  # B up 12, A cuts to 2... then
    plays = [(1, 700 - 10 * i, "B", 3) for i in range(4)] + [(2, 700 - 10 * i, "A", 2) for i in range(6)]  # B +12, A cuts 12
    _, _, st = run_pipeline(plays)
    cb = [s for s in st if s["category"] == "comeback"]
    assert cb
    for sn in cb[0]["snapshots"]:
        f = sn["facts"]
        if f["status"] == "trailing": assert "lead" not in sn["copy"]["headline"] and "erased" not in sn["copy"]["headline"] and f["current_deficit"] > 0

def test_overtime_late_pressure():
    plays = [(1, 700, "A", 2), (4, 100, "B", 2), (5, 200, "A", 2), (5, 150, "B", 2), (5, 100, "A", 2)]
    ev, t, st = run_pipeline(plays)
    assert any(s["category"] == "late_pressure" and s["subject"] == "P5" for s in st)

def _random_game(seed):
    r = random.Random(seed); plays = []; 
    for p in range(1, 5):
        rem = 700.0
        while rem > 10:
            rem -= r.uniform(5, 40); 
            if rem > 0: plays.append((p, round(rem, 2), r.choice("AAB"), r.choice([2, 2, 3, 1])))
    return plays

@pytest.mark.parametrize("seed", [1, 2, 3])
def test_no_future_leakage_prefix_equals_clipped_full(seed):
    ev, meta = normalize_game(make_raw(_random_game(seed))); t = teams_of(meta)
    full = build_stories(ev, t)
    for cut in range(5, len(ev), 17):
        prefix = build_stories(ev.iloc[: cut + 1].copy(), t)
        a = [(s["story_id"], x["scores"]["total"], x["copy"]["headline"], x["as_of_sequence"]) for s, x in visible_stories(full, cut)]
        b = [(s["story_id"], x["scores"]["total"], x["copy"]["headline"], x["as_of_sequence"]) for s, x in visible_stories(prefix, cut)]
        assert a == b, f"leak at cut {cut}"

def test_visible_never_references_future():
    ev, meta = normalize_game(make_raw(_random_game(9))); t = teams_of(meta); st = build_stories(ev, t)
    for cut in range(5, len(ev), 23):
        for s, x in visible_stories(st, cut):
            assert x["as_of_sequence"] <= cut and max(ev.sequence[ev.event_id.isin(x["evidence_event_ids"])]) <= cut

def test_verifier_catches_corrupted_numbers():
    plays = [(1, 600 - 20 * i, "A", 2) for i in range(5)]
    ev, t, st = run_pipeline(plays)
    ev_by_id = {r["event_id"]: r for r in ev.to_dict("records")}
    sn = copy.deepcopy([s for s in st if s["category"] == "scoring_run"][0]["snapshots"][-1])
    assert verify_snapshot("scoring_run", sn, ev_by_id, t) == []
    sn["facts"]["team_points"] += 2
    assert verify_snapshot("scoring_run", sn, ev_by_id, t) != []
    sn2 = copy.deepcopy([s for s in st if s["category"] == "scoring_run"][0]["snapshots"][-1]); sn2["evidence_event_ids"] = sn2["evidence_event_ids"][:-1] + ["bogus"]
    assert verify_snapshot("scoring_run", sn2, ev_by_id, t) == ["evidence ids missing"]

def test_random_games_all_snapshots_verify():
    for seed in (1, 2, 3, 4):
        ev, meta = normalize_game(make_raw(_random_game(seed))); t = teams_of(meta); st = build_stories(ev, t)
        assert verify_all(st, ev, t)["failed"] == 0

RAW = "data/raw/shufinskiy_2024/cdnnba_2024.csv"
@pytest.mark.skipif(not os.path.exists(RAW), reason="raw data not present (private)")
def test_real_game_no_leakage_and_verified():
    from pipeline.normalize import load_game_raw
    ev, meta = normalize_game(load_game_raw(RAW, 22400889)); t = teams_of(meta); full = build_stories(ev, t)
    assert verify_all(full, ev, t)["failed"] == 0
    for cut in (60, 150, 260, 380, 470):
        prefix = build_stories(ev.iloc[: cut + 1].copy(), t)
        f = lambda st: [(s["story_id"], x["scores"]["total"], x["copy"]["headline"]) for s, x in visible_stories(st, cut)]
        assert f(full) == f(prefix)
