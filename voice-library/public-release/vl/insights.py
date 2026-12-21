"""Numbers about the whole library for the Insights page: counts by month and hour, lengths, and sounds heard.

Only plain counts and lengths: no titles or transcript text. Archived recordings are left out, like every other list.
Each count matches the filter its bar links to on the All recordings page.
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy.orm import Session

from vl.db import Enrichment, Note, SoundEvent
from vl.library import HEARD, _archived

# Same cut-offs as the Length filter on the All recordings page: (key, label, from seconds, to seconds).
LENGTHS = [("u1", "Under 1 min", None, 60), ("1to10", "1 to 10 min", 60, 600), ("10to45", "10 to 45 min", 600, 2700), ("o45", "Over 45 min", 2700, None)]
SOUND_LABELS = ("baby_babble", "baby_laugh", "baby_cry", "crying", "whimper", "giggle", "laughter")
MAX_FILLED_MONTHS = 240


def _length_key(d: float) -> str:
    for key, _, lo, hi in LENGTHS:
        if (lo is None or d >= lo) and (hi is None or d < hi):
            return key
    return LENGTHS[-1][0]


def compute(s: Session) -> dict:
    archived = _archived(s)
    rows = [(i, rec, dur) for i, rec, dur in s.query(Note.id, Note.recorded_at, Note.duration_s).join(Enrichment, Enrichment.note_id == Note.id)
            if i not in archived]
    ids = {r[0] for r in rows}
    total = len(rows)
    lengths = [d for _, _, d in rows if d is not None]

    by_month: dict[str, int] = {}
    hours = [0] * 24
    undated = 0
    for _, rec, _ in rows:
        if rec is None:
            undated += 1
            continue
        key = f"{rec.year:04d}-{rec.month:02d}"
        by_month[key] = by_month.get(key, 0) + 1
        hours[rec.hour] += 1
    months = []
    if by_month:
        first, last = min(by_month), max(by_month)
        y, m = int(first[:4]), int(first[5:])
        ly, lm = int(last[:4]), int(last[5:])
        if (ly - y) * 12 + (lm - m) <= MAX_FILLED_MONTHS:   # fill the empty months so gaps are visible
            while (y, m) <= (ly, lm):
                k = f"{y:04d}-{m:02d}"
                months.append({"month": k, "count": by_month.get(k, 0)})
                y, m = (y + 1, 1) if m == 12 else (y, m + 1)
        else:
            months = [{"month": k, "count": by_month[k]} for k in sorted(by_month)]

    length_counts = {k: 0 for k, *_ in LENGTHS}
    for d in lengths:
        length_counts[_length_key(d)] += 1

    heard: dict[str, set[int]] = {}
    for nid, label in s.query(SoundEvent.note_id, SoundEvent.label).filter(SoundEvent.label.in_(SOUND_LABELS), SoundEvent.confidence >= HEARD):
        if nid in ids:
            heard.setdefault(label, set()).add(nid)

    return {
        "total": total,
        "total_s": round(sum(lengths), 1),
        "hours": round(sum(lengths) / 3600, 1),
        "average_s": round(sum(lengths) / len(lengths), 1) if lengths else None,
        "longest_s": max(lengths) if lengths else None,
        "shortest_s": min(lengths) if lengths else None,
        "without_length": total - len(lengths),
        "undated": undated,
        "months": months,
        "hours_of_day": hours,
        "lengths": [{"key": k, "label": label, "count": length_counts[k]} for k, label, _, _ in LENGTHS],
        "sounds": sorted(({"label": l, "count": len(n)} for l, n in heard.items()), key=lambda x: -x["count"]),
    }
