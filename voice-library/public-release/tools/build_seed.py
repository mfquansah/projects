#!/usr/bin/env python3
"""Build the demo's sample library (a library.db plus its audio) from the fictional recordings in demo/content.

    python tools/build_seed.py --out seed              # real models (what the Docker image runs)
    python tools/build_seed.py --out seed --fake       # fake embeddings, no sound detection (tests, quick checks)

The transcripts are the prepared scripts (the audio was generated from them), stated plainly on the demo page.
Embeddings come from the same model the app uses for uploads, so the samples behave like imported recordings.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from vl.db import Category, Enrichment, Note, Status, Transcript, make_session_factory  # noqa: E402
from vl.pipeline import index_note  # noqa: E402
from vl.sounds.store import analyze_note, record_sounds_error  # noqa: E402

TOPIC_TO_COLLECTION = {"Ideas": "Ideas", "Work & projects": "Work & projects", "Family": "Family memories",
                       "Reflections": "Personal reflections", "Home & life": "Other"}


def build_seed(out: Path, content: Path, audio_src: Path, embedder, tagger=None) -> int:
    out = Path(out)
    if out.exists():
        shutil.rmtree(out)
    (out / "audio").mkdir(parents=True)
    recs = json.loads((content / "recordings.json").read_text())["recordings"]
    timings = json.loads((content / "timings.json").read_text())
    factory = make_session_factory(out / "library.db")
    with factory() as s:
        cats = {c.name: c.id for c in s.query(Category)}
        for r in recs:
            src = Path(audio_src) / f"{r['id']}.m4a"
            dest = out / "audio" / src.name
            shutil.copy2(src, dest)
            tm = timings[r["id"]]
            segs = [{"start": t["start"], "end": t["end"], "text": seg[1]} for seg, t in zip(r["segments"], tm["segments"])]
            note = Note(sha256=hashlib.sha256(dest.read_bytes()).hexdigest(), path=f"audio/{dest.name}", original_name=r["file"],
                        recorded_at=dt.datetime.fromisoformat(r["recordedAt"]), date_source="metadata", duration_s=tm["durationS"])
            s.add(note)
            s.flush()
            s.add(Transcript(note_id=note.id, text=" ".join(x["text"] for x in segs), segments_json=json.dumps(segs), model_version="prepared-script"))
            s.add(Enrichment(note_id=note.id, title=r["title"], summary=r["summary"], category_id=cats[TOPIC_TO_COLLECTION[r["topic"]]],
                             tags_json=json.dumps(r["tags"]), junk_score=0.0, model_version="prepared"))
            s.commit()
            index_note(s, note, embedder)
            if tagger is not None:
                try:
                    analyze_note(s, tagger, note)
                except Exception as exc:  # noqa: BLE001 - sounds are a bonus
                    record_sounds_error(s, note.id, exc)
        return s.query(Note).count()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", required=True)
    ap.add_argument("--fake", action="store_true")
    ap.add_argument("--content", default=str(ROOT / "demo" / "content"))
    ap.add_argument("--audio", default=str(ROOT / "demo" / "public" / "audio"))
    a = ap.parse_args()
    if a.fake:
        from tests.conftest import FakeEmbedder
        embedder, tagger = FakeEmbedder(), None
    else:
        from vl.index.embeddings import SentenceTransformerEmbedder
        from vl.sounds.tagger import AudioSetTagger
        embedder, tagger = SentenceTransformerEmbedder(), AudioSetTagger()
    n = build_seed(Path(a.out), Path(a.content), Path(a.audio), embedder, tagger)
    print(f"Built the sample library: {n} recordings in {a.out}")


if __name__ == "__main__":
    main()
