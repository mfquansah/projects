import os, random, sqlite3
from datetime import datetime, timedelta
from pathlib import Path

COLS = ["cohort_week","signed_up","completed_profile","first_action","activated","profile_rate","activation_rate"]
TYPES = ["signup","profile_completed","first_action","activated"]

def gen(seed=20240):
    rnd = random.Random(seed); rows = []
    base = datetime(2024, 1, 1)
    def fmt(d): return d.strftime("%Y-%m-%d %H:%M:%S")
    for i in range(150):
        u = f"r{i}"; t0 = base + timedelta(seconds=rnd.randrange(0, 70 * 86400))
        rows.append((u, "signup", fmt(t0)))
        if rnd.random() < 0.5: rows.append((u, "signup", fmt(t0 + timedelta(hours=rnd.randrange(1, 90)))))
        for et, p in [("profile_completed", .7), ("first_action", .5), ("activated", .3)]:
            for _ in range(rnd.choice([0, 1, 1, 2, 3])):
                if rnd.random() < p: rows.append((u, et, fmt(t0 + timedelta(minutes=rnd.randrange(0, 20000)))))
        if rnd.random() < .1: rows.append((u, "first_action", fmt(t0 - timedelta(days=2))))  # before signup
    rows += [  # hand-built edge cases
        ("e1","signup","2024-01-07 23:59:59"), ("e1","profile_completed","2024-01-08 00:00:00"),
        ("e2","signup","2024-01-08 00:00:00"),
        ("e3","profile_completed","2023-12-31 10:00:00"), ("e3","signup","2024-01-02 10:00:00"),
        ("e4","signup","2024-01-02 10:00:00"), ("e4","signup","2024-01-03 10:00:00"),
        ("e5","signup","2024-01-02 10:00:00"), ("e5","profile_completed","2024-01-02 10:01:00"),
        ("e5","profile_completed","2024-01-02 10:02:00"), ("e5","profile_completed","2024-01-02 10:03:00"),
        ("e6","signup","2024-02-05 10:00:00"), ("e7","signup","2024-02-06 10:00:00"),   # cohort with no first_action
        ("e8","signup","2024-01-02 11:00:00"), ("e8","activated","2024-01-02 12:00:00"),  # skips steps
        (None,"signup","2024-01-02 10:00:00"), ("","signup","2024-01-02 10:00:00"),
        ("e9","signup",None), ("e9","signup",""), ("noSignup","activated","2024-01-05 10:00:00"),
    ]
    rnd.shuffle(rows)
    return rows

def expected(rows):
    ok = [r for r in rows if r[0] not in (None, "") and r[2] not in (None, "")]
    first = {}
    for u, t, ts in ok:
        if t == "signup": first[u] = min(first.get(u, ts), ts)
    coh = {}
    for u, st in first.items():
        d = datetime.strptime(st[:10], "%Y-%m-%d"); wk = (d - timedelta(days=d.weekday())).strftime("%Y-%m-%d")
        reach = {t for uu, t, ts in ok if uu == u and ts >= st}
        c = coh.setdefault(wk, [0, 0, 0, 0]); c[0] += 1
        for i, t in enumerate(TYPES[1:], 1): c[i] += t in reach
    out = []
    for wk in sorted(coh):
        s, p, a, v = coh[wk]
        out.append((wk, s, p, a, v, round(p / s, 4), None if a == 0 else round(v / a, 4)))
    return out

def run_candidate(rows):
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE events (user_id TEXT, event_type TEXT, event_ts TEXT)")
    con.executemany("INSERT INTO events VALUES (?,?,?)", rows)
    con.commit(); con.execute("PRAGMA query_only=ON")
    sql = (Path(os.environ["CANDIDATE_DIR"]) / "query.sql").read_text().strip().rstrip(";")
    cur = con.execute(sql)  # raises on multiple statements or writes
    return [d[0] for d in cur.description], cur.fetchall(), con

def test_columns_and_order():
    cols, rows, _ = run_candidate(gen())
    assert cols == COLS
    assert [r[0] for r in rows] == sorted(r[0] for r in rows)

def test_matches_independent_result():
    _, rows, _ = run_candidate(gen())
    exp = expected(gen())
    assert len(rows) == len(exp)
    for got, want in zip(rows, exp):
        assert got[:5] == want[:5]
        assert abs(got[5] - want[5]) < 1e-4
        assert (got[6] is None and want[6] is None) or abs(got[6] - want[6]) < 1e-4

def test_other_seed():
    _, rows, _ = run_candidate(gen(777))
    exp = expected(gen(777))
    assert [r[:5] for r in rows] == [e[:5] for e in exp]

def test_week_boundary_sunday_vs_monday():
    _, rows, _ = run_candidate([("a","signup","2024-01-07 23:59:59"), ("b","signup","2024-01-08 00:00:00")])
    assert [(r[0], r[1]) for r in rows] == [("2024-01-01", 1), ("2024-01-08", 1)]

def test_zero_denominator_is_null():
    _, rows, _ = run_candidate([("a","signup","2024-01-02 00:00:00")])
    assert rows[0][6] is None and rows[0][5] == 0.0

def test_duplicates_count_once():
    _, rows, _ = run_candidate([("a","signup","2024-01-02 00:00:00"),("a","signup","2024-01-03 00:00:00"),
                                ("a","profile_completed","2024-01-04 00:00:00"),("a","profile_completed","2024-01-05 00:00:00")])
    assert rows[0][1] == 1 and rows[0][2] == 1

def test_null_and_empty_ignored():
    _, rows, _ = run_candidate([(None,"signup","2024-01-02 00:00:00"),("","signup","2024-01-02 00:00:00"),
                                ("a","signup",None),("b","signup","2024-01-02 00:00:00")])
    assert rows[0][1] == 1

def test_events_before_signup_ignored():
    _, rows, _ = run_candidate([("a","profile_completed","2023-12-01 00:00:00"),("a","signup","2024-01-02 00:00:00")])
    assert rows[0][2] == 0

def test_query_is_read_only():
    _, _, con = run_candidate(gen())
    assert con.execute("SELECT COUNT(*) FROM events").fetchone()[0] == len(gen())
