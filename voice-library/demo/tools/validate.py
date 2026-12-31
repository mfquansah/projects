#!/usr/bin/env python3
"""Check that the audio files, the segment timestamps and the transcript agree. Needs ffmpeg and ffprobe.

    python demo/tools/validate.py

For every recording it checks that
  1. the .m4a exists and its real duration matches the duration in the data (within 0.25 s),
  2. every segment lies inside the audio and segments are in order,
  3. the audio is quiet in the gaps between segments and speech is present inside each segment
     (measured on the encoded file with ffmpeg, not taken from the timing file),
  4. the transcript text in library.json is exactly the script text.
Exit status is non-zero if anything fails, so it can gate a release.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / "public"


def duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)], capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def silences(path: Path) -> list[tuple[float, float]]:
    """(start, end) of every stretch quieter than -38 dB lasting 0.25 s or more, as found by ffmpeg in the encoded file."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "silencedetect=noise=-38dB:d=0.25", "-f", "null", "-"], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return list(zip(starts, ends + [duration(path)] * (len(starts) - len(ends))))


def main() -> int:
    lib = json.loads((PUB / "data" / "library.json").read_text())
    script = {r["id"]: r for r in json.loads((ROOT / "content" / "recordings.json").read_text())["recordings"]}
    bad = 0
    for rec in lib["recordings"]:
        problems = []
        audio = PUB / rec["audio"]
        if not audio.exists():
            print(f"{rec['id']}  MISSING {audio.name}"); bad += 1; continue
        real = duration(audio)
        if abs(real - rec["durationS"]) > 0.25:
            problems.append(f"duration {real:.2f}s in the file vs {rec['durationS']:.2f}s in the data")
        segs = rec["segments"]
        for a, b in zip(segs, segs[1:]):
            if b["start"] < a["end"]:
                problems.append(f"segments overlap at {a['end']:.2f}s")
        if segs[-1]["end"] > real + 0.05:
            problems.append("last segment ends after the audio does")
        sil = silences(audio)
        # gaps between segments should be silent; speech inside a segment should not be
        for a, b in zip(segs, segs[1:]):
            mid = (a["end"] + b["start"]) / 2
            if not any(s <= mid <= e for s, e in sil):
                problems.append(f"expected a pause around {mid:.2f}s but the audio is not quiet there")
        for s in segs:
            span = [x for x in sil if x[0] <= s["start"] + 0.15 and x[1] >= s["end"] - 0.15]
            if span:
                problems.append(f"segment at {s['start']:.2f}s sounds silent in the audio")
        want = [t for _, t in script[rec["id"]]["segments"]]
        if [s["text"] for s in segs] != want:
            problems.append("transcript text differs from the script")
        print(f"{rec['id']}  {'ok' if not problems else 'PROBLEMS'}  {real:6.1f}s  {len(segs)} segments")
        for p in problems:
            print("     -", p)
        bad += bool(problems)
    print("All audio, timestamps and transcripts agree." if not bad else f"{bad} recording(s) have problems.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
