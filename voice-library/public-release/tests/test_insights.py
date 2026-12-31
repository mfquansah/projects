"""Insights: the numbers on the Insights page, and that each bar's count matches the filter it links to."""
import datetime as dt

import pytest

from vl import insights, library as lib
from vl.db import Enrichment, Note, NoteFlag, SoundEvent


def add(s, n, recorded, duration):
    note = Note(sha256=f"x{n}", path=f"/tmp/{n}.m4a", original_name=f"{n}.m4a", recorded_at=recorded, date_source="metadata", duration_s=duration)
    s.add(note); s.flush()
    s.add(Enrichment(note_id=note.id, title=f"Note {n}", summary="s", model_version="t"))
    s.flush()
    return note.id


@pytest.fixture
def lib_s(session):
    ids = [
        add(session, 1, dt.datetime(2026, 1, 15, 9, 0), 60),        # exactly 1 minute: counts as "1 to 10"
        add(session, 2, dt.datetime(2026, 3, 2, 21, 30), 700),
        add(session, 3, dt.datetime(2026, 3, 20, 9, 10), 30),
        add(session, 4, None, None),                                # no date, no length
        add(session, 5, dt.datetime(2026, 3, 21, 9, 5), 100),       # archived below: must not be counted
    ]
    session.add(NoteFlag(note_id=ids[4], flag="archived"))
    session.add_all([SoundEvent(note_id=ids[0], label="baby_laugh", start_s=1, end_s=2, confidence=0.5, model_version="t"),
                     SoundEvent(note_id=ids[0], label="baby_laugh", start_s=5, end_s=6, confidence=0.9, model_version="t"),   # same note twice: counted once
                     SoundEvent(note_id=ids[1], label="baby_laugh", start_s=1, end_s=2, confidence=0.2, model_version="t"),  # only "possibly": not counted
                     SoundEvent(note_id=ids[2], label="crying", start_s=1, end_s=2, confidence=0.4, model_version="t"),
                     SoundEvent(note_id=ids[4], label="crying", start_s=1, end_s=2, confidence=0.9, model_version="t")])      # archived note
    session.commit()
    return session


def test_headline_numbers_skip_archived_and_unknowns(lib_s):
    d = insights.compute(lib_s)
    assert d["total"] == 4 and d["undated"] == 1 and d["without_length"] == 1
    assert d["hours"] == round((60 + 700 + 30) / 3600, 1) and d["total_s"] == 790
    assert d["longest_s"] == 700 and d["shortest_s"] == 30 and d["average_s"] == round(790 / 3, 1)


def test_months_fill_gaps_and_hours_of_day(lib_s):
    d = insights.compute(lib_s)
    assert d["months"] == [{"month": "2026-01", "count": 1}, {"month": "2026-02", "count": 0}, {"month": "2026-03", "count": 2}]
    assert d["hours_of_day"][9] == 2 and d["hours_of_day"][21] == 1 and sum(d["hours_of_day"]) == 3


def test_lengths_and_sounds(lib_s):
    d = insights.compute(lib_s)
    assert {x["key"]: x["count"] for x in d["lengths"]} == {"u1": 1, "1to10": 1, "10to45": 1, "o45": 0}
    assert d["sounds"] == [{"label": "baby_laugh", "count": 1}, {"label": "crying", "count": 1}]


def test_every_bar_matches_the_list_it_links_to(lib_s):
    d = insights.compute(lib_s)
    def n(**kw):
        return lib.browse_notes(lib_s, **kw)[1]
    assert n(since="2026-03-01", until="2026-03-31") == 2                      # a month bar
    assert n(hour=9) == d["hours_of_day"][9] and n(hour=21) == 1               # an hour bar
    assert n(min_s=600, max_s=2700) == 1 and n(max_s=60) == 2                  # length bars (the list's own cut-offs include the edge)
    assert n(sound="baby_laugh") == 1 and n(sound="crying") == 1               # a sound bar; the archived crying note is not listed
    assert n(sound="baby_laugh", hour=9) == 1 and n(sound="baby_laugh", hour=21) == 0


def test_bad_hour_is_refused(lib_s):
    with pytest.raises(ValueError, match="Hour"):
        lib.browse_notes(lib_s, hour=24)
