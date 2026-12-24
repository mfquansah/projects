import csv, pathlib, sqlite3
ROOT = pathlib.Path(__file__).resolve().parents[1]
COLS = ["cohort_week","signed_up","completed_profile","first_action","activated","profile_rate","activation_rate"]

def run():
    con = sqlite3.connect(":memory:")
    con.executescript((ROOT / "schema.sql").read_text())
    with open(ROOT / "events.csv", newline="") as f:
        rows = [tuple(v or None for v in r) for r in csv.reader(f)][1:]
    con.executemany("INSERT INTO events VALUES (?,?,?)", rows)
    con.execute("PRAGMA query_only=ON")
    cur = con.execute((ROOT / "query.sql").read_text().strip().rstrip(";"))
    return [d[0] for d in cur.description], cur.fetchall()

def test_shape_and_order():
    cols, rows = run()
    assert cols == COLS
    assert [r[0] for r in rows] == sorted(r[0] for r in rows) and len(rows) == 2
