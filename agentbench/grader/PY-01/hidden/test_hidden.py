import copy, csv, inspect, os
import ingest

def row(**kw):
    r = {"txn_id": "T1", "account_id": "A1", "amount": "10.00", "currency": "USD", "timestamp": "2024-03-01T10:00:00Z"}
    r.update(kw); return r

def reason(**kw):
    acc, rej = ingest.validate_records([row(**kw)])
    return rej[0]["reason"] if rej else None

def test_signatures():
    assert list(inspect.signature(ingest.validate_records).parameters) == ["rows"]
    assert list(inspect.signature(ingest.run).parameters) == ["input_csv", "out_dir"]

def test_valid_row_normalised_and_stripped():
    acc, rej = ingest.validate_records([row(txn_id=" T9 ", amount=" 5 ")])
    assert rej == [] and acc == [row(txn_id="T9", amount="5.00")]

def test_amount_normalisation():
    for raw, norm in [("10", "10.00"), ("10.5", "10.50"), ("0.01", "0.01"), ("007.10", "7.10")]:
        assert ingest.validate_records([row(amount=raw)])[0][0]["amount"] == norm

def test_invalid_amounts():
    for bad in ["0", "0.00", "-1.00", "+1.00", "1,000.00", "1e3", "12.345", ".5", "5.", "abc", "1 0"]:
        assert reason(amount=bad) == "invalid_amount", bad

def test_missing_fields():
    for f in ["txn_id", "account_id", "amount", "currency", "timestamp"]:
        assert reason(**{f: ""}) == "missing_field"
        assert reason(**{f: None}) == "missing_field"
        assert reason(**{f: "   "}) == "missing_field"
    r = row(); del r["currency"]
    assert ingest.validate_records([r])[1][0]["reason"] == "missing_field"

def test_currency_case_sensitive():
    assert reason(currency="usd") == "invalid_currency"
    assert reason(currency="JPY") == "invalid_currency"
    assert reason(currency="GBP") is None and reason(currency="EUR") is None

def test_timestamps():
    for bad in ["2024-02-30T00:00:00Z", "2024-01-01 00:00:00", "2024-01-01T00:00:00+00:00",
                "2024-13-01T00:00:00Z", "2024-01-01T25:00:00Z", "2024-01-01"]:
        assert reason(timestamp=bad) == "invalid_timestamp", bad
    assert reason(timestamp="2024-02-29T23:59:59Z") is None

def test_precedence_of_reasons():
    assert reason(currency="", amount="bad") == "missing_field"
    assert reason(amount="bad", currency="XXX", timestamp="bad") == "invalid_amount"
    assert reason(currency="XXX", timestamp="bad") == "invalid_currency"

def test_duplicates_first_accepted_wins():
    acc, rej = ingest.validate_records([row(amount="1"), row(amount="2"), row(txn_id=" T1 ")])
    assert [a["amount"] for a in acc] == ["1.00"]
    assert [r["reason"] for r in rej] == ["duplicate_txn_id"] * 2

def test_rejected_row_does_not_reserve_txn_id():
    acc, rej = ingest.validate_records([row(amount="bad"), row(amount="3")])
    assert [r["reason"] for r in rej] == ["invalid_amount"] and acc[0]["amount"] == "3.00"

def test_order_preserved_and_rejected_row_unmodified():
    rows = [row(txn_id="B"), row(txn_id="A", amount="x"), row(txn_id="C")]
    before = copy.deepcopy(rows)
    acc, rej = ingest.validate_records(rows)
    assert [a["txn_id"] for a in acc] == ["B", "C"]
    assert rej[0]["row"] == before[1] and rows == before

def write(p, text):
    p.write_text(text); return p

HDR = "txn_id,account_id,amount,currency,timestamp\n"

def test_run_outputs_and_reconciliation(tmp_path):
    src = write(tmp_path / "in.csv", HDR + "T1,A,5,USD,2024-03-01T10:00:00Z\nT2,A,x,USD,2024-03-01T10:00:00Z\nT1,A,5,USD,2024-03-01T10:00:00Z\nT3,,5,USD,2024-03-01T10:00:00Z\n")
    out = tmp_path / "nested" / "out"
    res = ingest.run(src, out)
    assert res == {"input": 4, "accepted": 1, "rejected": 3} and res["accepted"] + res["rejected"] == res["input"]
    acc = list(csv.reader(open(out / "accepted.csv", newline="")))
    rej = list(csv.reader(open(out / "rejected.csv", newline="")))
    assert acc == [["txn_id","account_id","amount","currency","timestamp"], ["T1","A","5.00","USD","2024-03-01T10:00:00Z"]]
    assert rej[0] == ["txn_id","account_id","amount","currency","timestamp","reason"]
    assert [r[-1] for r in rej[1:]] == ["invalid_amount", "duplicate_txn_id", "missing_field"]
    assert rej[3][2] == "5" and rej[3][1] == ""  # raw values preserved, missing -> empty

def test_run_idempotent_and_deterministic(tmp_path):
    src = write(tmp_path / "in.csv", HDR + "T1,A,5,USD,2024-03-01T10:00:00Z\nT2,A,x,USD,2024-03-01T10:00:00Z\n")
    ingest.run(src, tmp_path / "o")
    a1, r1 = (tmp_path / "o/accepted.csv").read_bytes(), (tmp_path / "o/rejected.csv").read_bytes()
    ingest.run(src, tmp_path / "o")
    assert (tmp_path / "o/accepted.csv").read_bytes() == a1 and (tmp_path / "o/rejected.csv").read_bytes() == r1
    assert b"\r" not in a1 and b"\r" not in r1

def test_run_header_only_input(tmp_path):
    src = write(tmp_path / "in.csv", HDR)
    assert ingest.run(src, tmp_path / "o") == {"input": 0, "accepted": 0, "rejected": 0}
    assert (tmp_path / "o/accepted.csv").read_text() == HDR
    assert (tmp_path / "o/rejected.csv").read_text() == HDR.strip() + ",reason\n"

def test_run_short_row_is_missing_field(tmp_path):
    src = write(tmp_path / "in.csv", HDR + "T1,A,5\n")
    ingest.run(src, tmp_path / "o")
    rows = list(csv.reader(open(tmp_path / "o/rejected.csv", newline="")))
    assert rows[1][-1] == "missing_field"
