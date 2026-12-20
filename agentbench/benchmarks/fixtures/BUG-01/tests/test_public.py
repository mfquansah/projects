import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from aggregate import summarize

def test_basic():
    r = summarize([{"group": "a", "value": 2}, {"group": "a", "value": 4}])
    assert r == {"a": {"count": 2, "total": 6, "mean": 3.0}}
