import copy, inspect
from aggregate import summarize

def test_signature():
    p = inspect.signature(summarize).parameters
    assert list(p) == ["rows", "key", "value"]
    assert p["key"].default == "group" and p["value"].default == "value"

def test_fractional_mean():
    r = summarize([{"group": "a", "value": 1}, {"group": "a", "value": 2}])
    assert r["a"]["mean"] == 1.5

def test_rounding():
    r = summarize([{"group": "a", "value": 1}, {"group": "a", "value": 1}, {"group": "a", "value": 2}])
    assert r["a"]["mean"] == 1.33

def test_zero_is_valid():
    r = summarize([{"group": "a", "value": 0}, {"group": "a", "value": 4}])
    assert r["a"]["count"] == 2 and r["a"]["total"] == 4 and r["a"]["mean"] == 2.0

def test_none_ignored():
    r = summarize([{"group": "a", "value": None}, {"group": "a", "value": 3}])
    assert r["a"]["count"] == 1 and r["a"]["mean"] == 3.0

def test_missing_value_ignored():
    r = summarize([{"group": "a"}, {"group": "a", "value": 3}])
    assert r["a"]["count"] == 1

def test_group_with_only_none():
    r = summarize([{"group": "b", "value": None}])
    assert r == {"b": {"count": 0, "total": 0, "mean": None}}

def test_sorted_keys():
    r = summarize([{"group": g, "value": 1} for g in ["c", "a", "b"]])
    assert list(r) == ["a", "b", "c"]

def test_input_not_mutated():
    rows = [{"group": "a", "value": None}, {"group": "a", "value": 0}, {"group": "a"}]
    before = copy.deepcopy(rows)
    summarize(rows)
    assert rows == before

def test_custom_keys():
    r = summarize([{"team": "x", "amt": 5.5}, {"team": "x", "amt": 4.5}], key="team", value="amt")
    assert r == {"x": {"count": 2, "total": 10.0, "mean": 5.0}}

def test_empty():
    assert summarize([]) == {}

def test_negative_values():
    r = summarize([{"group": "a", "value": -3}, {"group": "a", "value": 1}])
    assert r["a"]["total"] == -2 and r["a"]["mean"] == -1.0
