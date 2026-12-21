"""The synthetic demo game: deterministic, valid under the same hard checks as real data, fictional, and labelled."""
import json, re
import pandas as pd
from pipeline.normalize import normalize_game
from pipeline.validate import validate_events
from pipeline.synthetic import (DEMO_SEED, GAME_ID, REAL_NBA_TRICODES, SYNTHETIC_SOURCE, build_demo, generate_raw, meets_story_criteria)
from pipeline.build_game import build_stories, teams_of
from pipeline.narrate import verify_all


def test_generation_is_deterministic():
    a, b = generate_raw(DEMO_SEED), generate_raw(DEMO_SEED)
    pd.testing.assert_frame_equal(a, b)
    assert not a.equals(generate_raw(DEMO_SEED + 1))


def test_demo_seed_meets_declared_story_criteria_and_passes_hard_checks():
    raw = generate_raw(DEMO_SEED); ev, meta = normalize_game(raw)
    assert meets_story_criteria(ev)
    failed = [c["name"] for c in validate_events(ev, meta, raw) if not c["passed"]]
    assert failed == []  # hard AND warn checks, including coordinate geometry vs shotDistance


def test_demo_is_fictional():
    raw = generate_raw(DEMO_SEED); ev, meta = normalize_game(raw)
    assert not ({meta["home_abbr"], meta["away_abbr"]} & REAL_NBA_TRICODES)
    # players are jersey-number labels, never names
    assert all(re.fullmatch(r"(VEX|NOV) #\d+", n) for n in ev.player_name.dropna().unique())
    assert "synthetic" in SYNTHETIC_SOURCE["dataset"].lower() and "fictional" in SYNTHETIC_SOURCE["rights"].lower()


def test_demo_stories_verify():
    raw = generate_raw(DEMO_SEED); ev, meta = normalize_game(raw); t = teams_of(meta)
    st = build_stories(ev, t); v = verify_all(st, ev, t)
    assert v["checked"] > 0 and v["failed"] == 0
    assert {s["category"] for s in st} >= {"scoring_run", "comeback", "lead_change", "late_pressure"}


def test_export_is_labelled_and_has_no_result_fields(tmp_path):
    d, ver = build_demo(str(tmp_path))
    p = json.load(open(tmp_path / f"{GAME_ID}.json")); idx = json.load(open(tmp_path / "index.json"))
    assert p["game"]["synthetic"] is True and p["game"]["game_date"] == "synthetic"
    assert idx["games"][0]["synthetic"] is True and idx["games"][0]["base"] == "demo"
    for k in ("final_home_score_source", "final_away_score_source", "periods"): assert k not in p["game"]
    assert "Fictional" in p["quality"]["source"]["rights"]
