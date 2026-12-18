#!/usr/bin/env python3
"""Draw a chart of how long your recordings are (for the blog post). Run it on your Mac, against Voice Memos.

    python tools/duration_chart.py                       # finds Voice Memos itself
    python tools/duration_chart.py --folder ~/SomeFolder # or point it at a folder of recordings

It reads only each file's LENGTH (never the audio, names or dates) and writes recording-lengths.svg (and a .png on a
Mac) to your Desktop. The terminal prints totals only. It needs the 'mutagen' package, which the app already uses to read lengths.
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

LIMIT_MIN = 45
# (label, lower minute, upper minute); the last bucket is open-ended.
BUCKETS = [("Under 1 min", 0, 1), ("1 to 5 min", 1, 5), ("5 to 15 min", 5, 15), ("15 to 45 min", 15, 45), ("Over 45 min", 45, None)]


def bucketize(durations_s: list[float]) -> list[int]:
    """How many recordings fall in each bucket. Lower edges are inclusive (exactly 5 min is '5 to 15'); exactly 45 min is
    still '15 to 45', because only recordings LONGER than 45 minutes are skipped."""
    counts = [0] * len(BUCKETS)
    edges = [1, 5, 15, LIMIT_MIN]
    for d in durations_s:
        m = d / 60
        i = 0
        while i < len(edges) and m >= edges[i] and not (edges[i] == LIMIT_MIN and m <= LIMIT_MIN):
            i += 1
        counts[i] += 1
    return counts


def render_svg(durations_s: list[float]) -> str:
    counts = bucketize(durations_s)
    total = len(durations_s)
    long_n = counts[-1]
    long_h = sum(d for d in durations_s if d / 60 > LIMIT_MIN) / 3600
    W, H = 1000, 520
    left, right, top, bottom = 70, 40, 130, 90
    pw, ph = W - left - right, H - top - bottom
    peak = max(counts) or 1
    top_val = ((peak // 50) + 1) * 50 if peak > 100 else ((peak // 10) + 1) * 10
    bw = pw / len(counts)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Inter, -apple-system, Segoe UI, system-ui, sans-serif">',
         '<title>How long my recordings are</title>', f'<rect width="{W}" height="{H}" fill="#F2F0EF"/>',
         f'<text x="{left}" y="52" font-family="Newsreader, Georgia, serif" font-size="30" fill="#1F2429">How long are my recordings?</text>',
         f'<text x="{left}" y="80" font-size="15" fill="#5E6670">{total} recordings in Voice Memos, grouped by length</text>']
    for k in range(0, 5):   # gridlines
        v = top_val * k / 4
        y = top + ph - ph * v / top_val
        o.append(f'<line x1="{left}" y1="{y:.1f}" x2="{W-right}" y2="{y:.1f}" stroke="#E2DFDC"/>')
        o.append(f'<text x="{left-10}" y="{y+5:.1f}" text-anchor="end" font-size="13" fill="#5E6670">{int(v)}</text>')
    for i, ((label, _, _), c) in enumerate(zip(BUCKETS, counts)):
        h = ph * c / top_val
        x = left + i * bw + bw * 0.18
        w = bw * 0.64
        y = top + ph - h
        dark = i == len(counts) - 1
        o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{max(h, 0):.1f}" rx="8" fill="{"#2F3A44" if dark else "#A8A5A1"}"/>')
        o.append(f'<text x="{x + w/2:.1f}" y="{y-10:.1f}" text-anchor="middle" font-size="16" font-weight="600" fill="#1F2429">{c}</text>')
        o.append(f'<text x="{x + w/2:.1f}" y="{top+ph+28}" text-anchor="middle" font-size="14" fill="#1F2429">{label}</text>')
    lx = left + (len(counts) - 1) * bw
    o.append(f'<line x1="{lx:.1f}" y1="{top-8}" x2="{lx:.1f}" y2="{top+ph}" stroke="#2F3A44" stroke-width="1.5" stroke-dasharray="5 5"/>')
    o.append(f'<text x="{lx-8:.1f}" y="{top-14}" text-anchor="end" font-size="13" fill="#2F3A44">45-minute limit: longer ones are skipped</text>')
    if long_n:
        o.append(f'<text x="{W-right}" y="{top+30}" text-anchor="end" font-size="15" fill="#1F2429">{long_n} over 45 min</text>')
        o.append(f'<text x="{W-right}" y="{top+52}" text-anchor="end" font-size="15" fill="#5E6670">≈ {long_h:.0f} hours of audio</text>')
    o.append('</svg>')
    return "\n".join(o)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--folder", help="folder of recordings (default: your Voice Memos library)")
    ap.add_argument("--out", default="~/Desktop", help="where to save the chart (default: your Desktop)")
    a = ap.parse_args()

    from vl.ingest.importer import probe_duration
    from vl.voicememos import audio_files, find_voice_memos
    if a.folder:
        folder = Path(a.folder).expanduser()
    else:
        vm = find_voice_memos()
        if not vm["found"]:
            print(vm["problem"]); return 1
        folder = Path(vm["path"])
    try:
        files = audio_files(folder)
    except PermissionError:
        from vl.voicememos import PERMISSION_HELP
        print(PERMISSION_HELP); return 1
    durations, unreadable = [], 0
    for i, f in enumerate(files, 1):
        d = probe_duration(f)
        if d is None:
            unreadable += 1
        else:
            durations.append(d)
        if i % 100 == 0:
            print(f"  read {i} of {len(files)}...")
    if not durations:
        print("No lengths could be read. Is the 'mutagen' package installed? Try: pip install mutagen"); return 1
    out = Path(a.out).expanduser(); out.mkdir(parents=True, exist_ok=True)
    svg = out / "recording-lengths.svg"
    svg.write_text(render_svg(durations))
    counts = bucketize(durations)
    print(f"\n{len(durations)} recordings measured" + (f" ({unreadable} could not be read)" if unreadable else ""))
    for (label, _, _), c in zip(BUCKETS, counts):
        print(f"  {label:<14} {c}")
    print(f"  over 45 min: about {sum(d for d in durations if d / 60 > LIMIT_MIN) / 3600:.0f} hours of audio")
    print(f"\nSaved {svg}")
    if sys.platform == "darwin":   # Quick Look can turn the SVG into a PNG
        try:
            subprocess.run(["qlmanage", "-t", "-s", "2000", "-o", str(out), str(svg)], capture_output=True, timeout=60)
            png = out / "recording-lengths.svg.png"
            if png.exists():
                png.rename(out / "recording-lengths.png"); print(f"Saved {out / 'recording-lengths.png'}")
        except Exception:  # noqa: BLE001 - the SVG is enough
            pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
