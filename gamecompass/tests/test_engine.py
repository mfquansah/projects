"""Unit tests on a CLEARLY SYNTHETIC fixture (not real games). Known answers only."""
import numpy as np
from engine import Catalog, Popularity, ItemItemCF, Recommender, Request, rank_pct

def g(i, title, tags, genres=(), specs=(), date="2015-01-01"):
    return {"game_id": str(i), "title": title, "tags": list(tags), "genres": list(genres), "specs": list(specs),
            "release_date": date}

GAMES = [
    g(0, "Alpha Farm", ["Farming", "Relaxing"], ["Simulation"], ["Single-player"]),
    g(1, "Beta Farm", ["Farming", "Relaxing"], ["Simulation"], ["Single-player", "Local Co-op"]),
    g(2, "Gamma Farm", ["Farming", "Cozy"], ["Simulation"], ["Single-player", "Local Co-op"]),
    g(3, "Delta Shooter", ["Shooter", "FPS"], ["Action"], ["Multi-player"]),
    g(4, "Echo Shooter", ["Shooter", "FPS"], ["Action"], ["Multi-player", "Local Co-op"]),
    g(5, "Foxtrot Puzzle", ["Puzzle", "Relaxing"], ["Casual"], []),                 # specs unknown
    g(6, "Golf Future", ["Farming", "Relaxing"], ["Simulation"], ["Local Co-op"], date="2030-01-01"),
    g(7, "Hotel Puzzle", ["Puzzle", "Relaxing"], ["Casual"], ["Single-player"]),
]
# users: u0..u5 like items 0 and 1 together; u6,u7 like 3 and 4 together
U = [0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7, 0, 1]
I = [0,1,0,1,0,1,0,1,0,1,0,1,3,4,3,4, 2, 2]
U, I = np.array(U), np.array(I)

def build(use_cf=True):
    cat = Catalog(GAMES); pop = Popularity(U, I, cat.n)
    cf = ItemItemCF(U, I, cat.n, min_cooc=2, shrink=1.0, topk=5, chunk=3) if use_cf else None
    return Recommender(cat, pop, cf, "test")

def test_popularity_known_answer():
    p = Popularity(U, I, 8)
    assert list(p.users[:5]) == [6, 6, 2, 2, 2]
    assert np.isclose(p.score[0], np.log1p(6))

def test_cf_known_answer():
    cf = build().cf
    # items 0,1 co-occur 6 times; cosine = 6/sqrt(7*6)... users with item0: u0-5 =6 ; item1: u0-5 =6 -> cos=1, shrink 6/7
    assert cf.nbr[0][0] == 1 and np.isclose(cf.sim[0][0], 1.0 * 6 / 7, atol=1e-5)
    assert cf.support[0][0] == 6
    assert 3 not in cf.nbr[0]            # no co-occurrence -> not a neighbour (no fake neighbours)

def test_hidden_and_liked_excluded():
    rec = build(); out = rec.recommend(Request(liked=["0"], hidden=["1"], limit=7))
    ids = [o["game_id"] for o in out]
    assert "1" not in ids and "0" not in ids

def test_hard_constraint_requires_verified_spec():
    rec = build(); out = rec.recommend(Request(liked=["0"], required_specs=["Local Co-op"], limit=8))
    ids = {o["game_id"] for o in out}
    assert ids <= {"1", "2", "4", "6"}            # 5 has unknown specs -> must be excluded, never assumed
    assert "5" not in ids

def test_as_of_release_cutoff():
    rec = build(); out = rec.recommend(Request(liked=["0"], release_before="2020-01-01", limit=8))
    assert "6" not in {o["game_id"] for o in out}  # released after as-of date

def test_cold_start_falls_back_to_popularity_labelled():
    rec = build(); out = rec.recommend(Request(limit=3))
    assert all(o["mode"] == "popularity_fallback" for o in out)
    assert [o["game_id"] for o in out][:2] == ["0", "1"]   # most popular, deterministic

def test_feedback_changes_ranking():
    rec = build()
    a = [o["game_id"] for o in rec.recommend(Request(liked=["0"], limit=3))]
    b = [o["game_id"] for o in rec.recommend(Request(liked=["3"], limit=3))]
    assert a[0] in ("1", "2", "6", "7") and b[0] == "4" and a != b

def test_missing_cf_renormalises_and_reports_none():
    rec = build(); out = rec.recommend(Request(liked=["0"], limit=8))
    cold = [o for o in out if o["components"]["cf"] is None]
    assert cold and all(0 <= o["score"] <= 1 for o in cold)   # content+pop only, weights renormalised

def test_determinism_and_tiebreak():
    rec = build(); r = Request(liked=["0"], limit=6)
    assert [o["game_id"] for o in rec.recommend(r)] == [o["game_id"] for o in rec.recommend(r)]
    x = np.array([1., 1., 1., 0.5]); assert list(rank_pct(x, np.ones(4, bool))[:3]) == [1., 1., 1.]

def test_mmr_diversifies():
    rec = build(use_cf=False)
    base = [o["game_id"] for o in rec.recommend(Request(intent_tags=["relaxing"], limit=4, mmr_lambda=1.0))]
    div = [o["game_id"] for o in rec.recommend(Request(intent_tags=["relaxing"], limit=4, mmr_lambda=0.3))]
    assert base[0] == div[0] and base != div

def test_reasons_match_scores():
    rec = build(); out = rec.recommend(Request(liked=["0"], limit=3))
    for o in out:
        codes = [r["code"] for r in o["reasons"]]
        assert "liked_by_overlapping_players" in codes if o["components"]["cf"] is not None else True

def test_pop_min_support_marks_pop_unavailable():
    rec = build(); out = rec.recommend(Request(liked=["0"], pop_min_support=3, limit=8))
    by = {o["game_id"]: o for o in out}
    assert by and all(o["components"]["pop"] is None for o in out if rec.pop.users[int(o["game_id"])] < 3)

def test_cold_slots_labelled_and_low_support():
    rec = build(use_cf=False); out = rec.recommend(Request(liked=["0"], cold_slots=2, cold_threshold=2, limit=5))
    cold = [o for o in out if any(r["code"] == "new_title_content_match" for r in o["reasons"])]
    assert len(cold) == 2 and all(rec.pop.users[int(o["game_id"])] <= 2 for o in cold)
    assert len({o["game_id"] for o in out}) == len(out)

def test_intent_strict_only_returns_tagged_games():
    rec = build(use_cf=False)
    loose = rec.recommend(Request(intent_tags=["relaxing"], limit=8))
    strict = rec.recommend(Request(intent_tags=["relaxing"], intent_strict=True, limit=8))
    assert strict and all(any(x["code"] == "matches_requested_tags" for x in o["reasons"]) for o in strict)
    assert loose  # default behaviour unchanged
