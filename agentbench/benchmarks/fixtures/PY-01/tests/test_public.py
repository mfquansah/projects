import sys, pathlib, csv
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
import ingest

def test_sample(tmp_path):
    res = ingest.run(ROOT / "data/sample_transactions.csv", tmp_path)
    assert res == {"input": 3, "accepted": 1, "rejected": 2}
    reasons = [r["reason"] for r in csv.DictReader(open(tmp_path / "rejected.csv", newline=""))]
    assert reasons == ["invalid_amount", "duplicate_txn_id"]
