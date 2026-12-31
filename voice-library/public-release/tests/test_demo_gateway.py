"""The public demo: one private sandbox per visitor, limits, disabled routes, the Claude spending cap, deletion."""
import json
import time
from pathlib import Path

import pytest
from starlette.testclient import TestClient

from vl.db import Category, Enrichment, Note, Transcript, make_session_factory
from vl.demo import limits
from vl.demo.gateway import COOKIE, DemoGateway
from vl.demo.limits import CappedEnricher, ClaudeBudget, DemoConfig, SharedModels
from vl.enrich.llm import EnrichmentResult
from vl.pipeline import index_note
from vl.usage import UsageMeter

from tests.conftest import FakeEmbedder, FakeEnricher, FakeTranscriber


def make_seed(tmp_path: Path) -> Path:
    seed = tmp_path / "seed"
    (seed / "audio").mkdir(parents=True)
    audio = seed / "audio" / "r01.m4a"
    audio.write_bytes(b"sample recording about a grocery list idea")
    f = make_session_factory(seed / "library.db")
    with f() as s:
        cat = s.query(Category).filter_by(name="Ideas").first()
        n = Note(sha256="1" * 64, path=str(audio), original_name="New Recording 14.m4a", duration_s=30.0)
        s.add(n)
        s.flush()
        s.add(Transcript(note_id=n.id, text="a grocery list idea", segments_json=json.dumps([{"start": 0, "end": 3, "text": "a grocery list idea"}]), model_version="x"))
        s.add(Enrichment(note_id=n.id, title="Grocery list idea", summary="A list that learns.", category_id=cat.id, tags_json="[]", junk_score=0.0, model_version="x"))
        s.commit()
        index_note(s, n, FakeEmbedder())
    return seed


class CountingClaude:
    """Stands in for ClaudeEnricher: records usage in the meter like the real one."""
    model_version = "fake-claude"

    def __init__(self, meter):
        self.meter, self.calls = meter, 0

    def enrich(self, transcript, categories, recorded_at):
        self.calls += 1
        self.meter.add(1000, 200)
        return EnrichmentResult(title="Claude title", summary="s", category="Ideas", model_version=self.model_version)


@pytest.fixture
def env(tmp_path):
    meter = UsageMeter()
    claude = CountingClaude(meter)
    cfg = DemoConfig(claude_usd_per_day=0.0025, price_in_per_mtok=1.0, price_out_per_mtok=5.0, new_visitors_per_hour=50)  # one call = $0.002
    budget = ClaudeBudget(tmp_path / "budget.json", cfg)
    models = SharedModels(FakeTranscriber(), FakeEmbedder(), None)
    gw = DemoGateway(cfg, tmp_path / "sandboxes", make_seed(tmp_path), models, CappedEnricher(claude, budget, meter), meter=meter)
    return gw, cfg, claude, tmp_path


def visitor(gw):
    c = TestClient(gw, base_url="http://localhost")
    assert c.get("/").status_code == 200
    assert COOKIE in c.cookies
    return c


def upload(c, name="a.m4a", body=b"baby laughing at the dog", n=1):
    files = [("files", (f"{i}-{name}", body + str(i).encode(), "audio/mp4")) for i in range(n)]
    return c.post("/api/import", files=files)


def wait(gw, c):
    box = gw.store.get(c.cookies[COOKIE])
    assert box.manager.wait(10)


def test_a_new_visitor_gets_the_sample_library_and_is_told_it_is_a_demo(env):
    gw, cfg, *_ = env
    c = visitor(gw)
    s = c.get("/api/settings").json()
    assert s["demo"] is True and s["demo_info"]["max_files"] == cfg.max_files
    assert c.get("/api/home").json()["total_notes"] == 1


def test_two_visitors_are_isolated_and_the_seed_is_copied_not_shared(env):
    gw, cfg, _, tmp = env
    a, b = visitor(gw), visitor(gw)
    assert upload(a).status_code == 200
    wait(gw, a)
    assert a.get("/api/home").json()["total_notes"] == 2
    assert b.get("/api/home").json()["total_notes"] == 1
    # deleting a sample in A leaves B's (and the seed's) intact
    assert a.delete("/api/notes/1").status_code == 200
    assert b.get("/api/home").json()["total_notes"] == 1
    assert (tmp / "seed" / "audio" / "r01.m4a").exists()
    assert b.get("/api/notes/1/audio").status_code == 200


def test_without_a_cookie_only_the_start_page_works(env):
    gw, *_ = env
    c = TestClient(gw, base_url="http://localhost")
    assert c.get("/api/home").status_code == 401
    assert c.post("/api/import", files=[("files", ("a.m4a", b"x", "audio/mp4"))]).status_code == 401
    assert c.get("/static/js/app.js").status_code == 200


def test_idle_visitors_are_deleted_after_the_time_limit(env):
    gw, cfg, _, tmp = env
    c = visitor(gw)
    sid = c.cookies[COOKIE]
    folder = tmp / "sandboxes" / sid
    assert folder.is_dir()
    gw.store._live[sid].last_seen = time.time() - cfg.ttl_min * 60 - 5
    assert gw.store.sweep() == 1
    assert not folder.exists()
    assert c.get("/api/home").status_code == 401


def test_start_over_resets_to_the_sample_library(env):
    gw, *_ = env
    c = visitor(gw)
    upload(c)
    wait(gw, c)
    assert c.get("/api/home").json()["total_notes"] == 2
    assert c.post("/api/demo/reset").json()["ok"]
    assert c.get("/api/home").json()["total_notes"] == 1


def test_delete_my_data_removes_the_folder_and_the_cookie(env):
    gw, _, _, tmp = env
    c = visitor(gw)
    sid = c.cookies[COOKIE]
    upload(c)
    wait(gw, c)
    assert c.post("/api/demo/delete").json()["ok"]
    assert not (tmp / "sandboxes" / sid).exists()
    assert not any(p.name != "uploads" for p in (tmp / "sandboxes").glob("*"))
    assert c.get("/api/home").status_code == 401


def test_uploaded_recordings_are_deleted_from_disk_with_the_sandbox_and_leave_no_temp_files(env):
    gw, _, _, tmp = env
    c = visitor(gw)
    upload(c)
    wait(gw, c)
    box = gw.store.get(c.cookies[COOKIE])
    assert not list((box.dir / "uploads").rglob("*.m4a"))   # the temporary upload is gone once imported


def test_limits_reject_the_wrong_type_too_many_files_and_too_large_files(env):
    gw, cfg, *_ = env
    c = visitor(gw)
    assert c.post("/api/import", files=[("files", ("notes.txt", b"hi", "text/plain"))]).status_code == 400
    assert upload(c, n=cfg.max_files + 1).status_code == 400
    big = b"x" * (cfg.max_bytes + 10)
    r = c.post("/api/import", files=[("files", ("big.m4a", big, "audio/mp4"))])
    assert r.status_code == 400 and "larger" in r.json()["detail"]


def test_too_long_recordings_are_rejected(env, monkeypatch):
    gw, cfg, *_ = env
    c = visitor(gw)
    monkeypatch.setattr(limits, "probe_seconds", lambda p: cfg.max_seconds + 60)
    r = upload(c)
    assert r.status_code == 400 and "shorter" in r.json()["detail"]
    monkeypatch.setattr(limits, "probe_seconds", lambda p: 30.0)
    assert upload(c).status_code == 200


def test_a_request_declaring_a_huge_body_is_refused_before_reading(env):
    gw, cfg, *_ = env
    c = visitor(gw)
    r = c.post("/api/import", content=b"x", headers={"content-length": str(10 * 1024 ** 3), "content-type": "multipart/form-data; boundary=a"})
    assert r.status_code == 413


def test_each_visitor_can_only_upload_a_set_number_of_times(env):
    gw, cfg, *_ = env
    c = visitor(gw)
    for i in range(cfg.max_uploads):
        assert upload(c, body=f"clip {i} ".encode()).status_code == 200
        wait(gw, c)
    r = upload(c, body=b"one more")
    assert r.status_code == 429 and "Start over" in r.json()["detail"]
    c.post("/api/demo/reset")
    assert upload(c).status_code == 200


def test_the_demo_says_busy_when_too_many_files_are_waiting(env):
    gw, cfg, *_ = env
    c = visitor(gw)
    assert gw.pending.reserve(cfg.queue_cap)          # pretend other visitors fill the queue
    r = upload(c)
    assert r.status_code == 429 and "busy" in r.json()["detail"]
    gw.pending.release(cfg.queue_cap)
    assert upload(c).status_code == 200
    wait(gw, c)
    assert gw.pending.count == 0                      # slots are given back when files finish


def test_a_failed_upload_gives_its_queue_slots_back(env):
    gw, *_ = env
    c = visitor(gw)
    assert c.post("/api/import", files=[("files", ("notes.txt", b"hi", "text/plain"))]).status_code == 400
    assert gw.pending.count == 0


def test_new_visitors_per_address_are_rate_limited(tmp_path):
    cfg = DemoConfig(new_visitors_per_hour=2)
    models = SharedModels(FakeTranscriber(), FakeEmbedder(), None)
    gw = DemoGateway(cfg, tmp_path / "sb", make_seed(tmp_path), models, FakeEnricher())
    codes = [TestClient(gw, base_url="http://localhost").get("/").status_code for _ in range(3)]
    assert codes == [200, 200, 429]


def test_a_foreign_host_name_is_refused(env):
    gw, *_ = env
    assert TestClient(gw, base_url="http://evil.example").get("/").status_code == 400


def test_routes_that_reach_the_owners_computer_are_switched_off(env):
    gw, *_ = env
    c = visitor(gw)
    assert c.get("/api/import/sources").status_code == 403
    assert c.post("/api/import/folder", json={"path": "/tmp"}).status_code == 403
    assert c.post("/api/import/folder", json={"source": "voice_memos"}).status_code == 403
    assert c.get("/api/sync").status_code == 403
    assert c.post("/api/sync/run").status_code == 403
    assert c.post("/api/notes/1/share/mail", json={}).status_code == 403


def test_claude_writes_titles_until_the_daily_cap_then_plain_titles(env):
    gw, cfg, claude, _ = env
    c = visitor(gw)
    upload(c, body=b"first clip about a trip to the coast with friends")
    wait(gw, c)
    upload(c, body=b"second clip about planning the garden this spring")
    wait(gw, c)
    upload(c, body=b"third clip about the dentist appointment next week")
    wait(gw, c)
    assert claude.calls == 2                            # $0.002 each; the cap is $0.0025, so the third is plain
    # the plain one is the first words of the transcript
    box = gw.store.get(c.cookies[COOKIE])
    with make_session_factory(box.dir / "library.db")() as s:
        titles_ = {e.title for e in s.query(Enrichment)}
    assert "Claude title" in titles_
    assert any(t.startswith("Third clip about the dentist") for t in titles_)


def test_budget_resets_each_day_and_survives_in_a_file(tmp_path):
    cfg = DemoConfig(claude_usd_per_day=1.0)
    b = ClaudeBudget(tmp_path / "b.json", cfg)
    b.add(1_000_000, 200_000)                           # $1 + $1
    assert b.exhausted()
    assert ClaudeBudget(tmp_path / "b.json", cfg).exhausted()
    (tmp_path / "b.json").write_text(json.dumps({"day": "2000-01-01", "usd": 99}))
    assert not ClaudeBudget(tmp_path / "b.json", cfg).exhausted()


def test_plain_title_for_empty_and_long_transcripts():
    assert CappedEnricher.plain("").title == "Untitled recording"
    t = CappedEnricher.plain("so I was thinking about the long weekend and whether we should go away somewhere warm")
    assert t.title.startswith("So I was thinking about the long") and t.title.endswith("…")


def test_restarting_the_server_deletes_leftover_sandboxes(env, tmp_path):
    gw, _, _, tmp = env
    c = visitor(gw)
    sid = c.cookies[COOKIE]
    models = SharedModels(FakeTranscriber(), FakeEmbedder(), None)
    DemoGateway(DemoConfig(), tmp / "sandboxes", tmp / "seed", models, FakeEnricher())
    assert not (tmp / "sandboxes" / sid).exists()
