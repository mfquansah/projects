"""Known-answer tests. The fixture below is SYNTHETIC and exists for development testing only;
it is never exported or shown as real game data."""
import pandas as pd, pytest
from pipeline.normalize import parse_clock, elapsed_seconds, period_length, normalize_game
from pipeline.validate import validate_events

def test_parse_clock():
    assert parse_clock("PT09M27.00S") == 567.0
    assert parse_clock("PT00M25.70S") == pytest.approx(25.7)
    with pytest.raises(ValueError): parse_clock("9:27")

def test_overtime_elapsed_and_lengths():
    assert period_length(4) == 720 and period_length(5) == 300 and period_length(6) == 300
    assert elapsed_seconds(1, 720) == 0 and elapsed_seconds(4, 0) == 2880
    assert elapsed_seconds(5, 300) == 2880 and elapsed_seconds(5, 0) == 3180
    assert elapsed_seconds(6, 150) == 3180 + 150

def _fixture():
    r = lambda n, p, clk, typ, sub, tid, tri, pid, res, sh, sa: dict(
        gameId=1, actionNumber=n, orderNumber=n * 10, period=p, clock=clk, actionType=typ, subType=sub,
        teamId=tid, teamTricode=tri, personId=pid, playerNameI=None, shotResult=res, scoreHome=sh, scoreAway=sa,
        xLegacy=None, yLegacy=None, possession=0, edited="x", shotDistance=None)
    return pd.DataFrame([
        r(1, 1, "PT12M00.00S", "period", "start", None, None, 0, None, 0, 0),
        r(2, 1, "PT11M00.00S", "2pt", "Layup", 10, "AAA", 7, "Made", 2, 0),
        r(3, 1, "PT10M00.00S", "3pt", "Jump Shot", 20, "BBB", 8, "Made", 2, 3),
        r(4, 1, "PT10M00.00S", "freethrow", "1 of 2", 10, "AAA", 7, "Made", 3, 3),   # same clock: tie-break by order
        r(5, 1, "PT00M00.00S", "period", "end", None, None, 0, None, 3, 3),
        r(6, 5, "PT05M00.00S", "period", "start", None, None, 0, None, 3, 3),
        r(7, 5, "PT00M00.00S", "game", "end", None, None, 0, None, 3, 3),
    ])

def test_clean_fixture_passes_hard_checks():
    raw = _fixture(); ev, meta = normalize_game(raw)
    assert (meta["home_abbr"], meta["away_abbr"]) == ("AAA", "BBB")
    failed = [c["name"] for c in validate_events(ev, meta, raw) if c["severity"] == "hard" and not c["passed"]]
    assert failed == []
    assert ev.elapsed_s.iloc[-1] == 2880 + 300  # OT period handled

def test_score_corruption_is_caught():
    raw = _fixture(); raw.loc[2, "scoreAway"] = 4
    ev, meta = normalize_game(raw)
    failed = [c["name"] for c in validate_events(ev, meta, raw) if not c["passed"]]
    assert "recomputed_score_equals_source_score" in failed

def test_clock_going_backwards_is_caught():
    raw = _fixture(); raw.loc[3, "clock"] = "PT11M30.00S"
    ev, meta = normalize_game(raw)
    failed = [c["name"] for c in validate_events(ev, meta, raw) if not c["passed"]]
    assert "clock_nonincreasing_within_period" in failed
