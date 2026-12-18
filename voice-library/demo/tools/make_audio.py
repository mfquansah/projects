#!/usr/bin/env python3
"""Make the demo's sample audio from the scripts in demo/content/recordings.json.

    pip install piper-tts numpy        (plus ffmpeg on the PATH, or macOS afconvert, for the final .m4a)
    python demo/tools/make_audio.py

Each segment is spoken by a synthetic (Piper) voice as its OWN clip. The clips are trimmed, joined with short pauses and
encoded to .m4a. Because the clips are joined by this script, every segment's start and end time is known exactly: the
timestamps are constructed, not estimated. `tools/validate.py` then cross-checks them against silences in the encoded file.

Writes demo/public/audio/<id>.m4a and demo/content/timings.json (durations, segment times, waveform peaks).
No real person's voice is used or cloned. Voices are the open-source Piper voices listed in VOICES, chosen because their model cards say public domain or CC0 (no attribution or non-commercial terms).
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content" / "recordings.json"
TIMINGS = ROOT / "content" / "timings.json"
AUDIO = ROOT / "public" / "audio"
VOICE_DIR = ROOT / ".cache" / "voices"       # downloaded voice models (not committed)
RATE = 22050
LEAD, TAIL = 0.45, 0.60                      # seconds of room tone before the first and after the last segment
PAUSE_SAME, PAUSE_SWAP = 0.50, 0.85          # between segments by the same speaker / when the speaker changes
PEAKS = 96

# speaker letter -> Piper voice. Three different voices so the sample library doesn't sound like one person.
VOICES = {"A": "en_US-john-medium", "B": "en_US-joe-medium", "C": "en_US-kristin-medium"}


def load_voice(name: str):
    try:
        from piper_tts import PiperVoice  # newer package name
    except ImportError:
        from piper import PiperVoice
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    model = VOICE_DIR / f"{name}.onnx"
    if not model.exists():
        print(f"Downloading voice {name} ...")
        subprocess.run([sys.executable, "-m", "piper.download_voices", name, "--download-dir", str(VOICE_DIR)], check=True)
    return PiperVoice.load(str(model))


def speak(voice, text: str) -> tuple[np.ndarray, int]:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        path = f.name
    try:
        with wave.open(path, "wb") as wf:
            if hasattr(voice, "synthesize_wav"):
                voice.synthesize_wav(text, wf)
            else:
                voice.synthesize(text, wf)
        with wave.open(path, "rb") as wf:
            rate = wf.getframerate()
            data = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    finally:
        Path(path).unlink(missing_ok=True)
    return data, rate


def trim(x: np.ndarray, floor: float = 0.012) -> np.ndarray:
    """Cut leading and trailing near-silence so a segment's start/end are where the speech starts/ends."""
    loud = np.flatnonzero(np.abs(x) > floor * max(np.abs(x).max(), 1e-6) * 4)
    if not loud.size:
        return x
    pad = int(0.03 * RATE)
    return x[max(0, loud[0] - pad): min(len(x), loud[-1] + pad)]


def resample(x: np.ndarray, src: int) -> np.ndarray:
    if src == RATE:
        return x
    n = int(round(len(x) * RATE / src))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)


def encode(wav_path: Path, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    if shutil.which("ffmpeg"):
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path), "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", str(out)]
    elif shutil.which("afconvert"):
        cmd = ["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", str(wav_path), str(out)]
    else:
        raise SystemExit("Need ffmpeg or afconvert (macOS) to encode .m4a")
    subprocess.run(cmd, check=True)


def main() -> int:
    recs = json.loads(CONTENT.read_text())["recordings"]
    voices = {k: load_voice(v) for k, v in VOICES.items()}
    only = set(sys.argv[1:])
    timings = json.loads(TIMINGS.read_text()) if TIMINGS.exists() and only else {}
    for rec in recs:
        if only and rec["id"] not in only:
            continue
        pieces, segs, t, prev = [np.zeros(int(LEAD * RATE), dtype=np.float32)], [], LEAD, None
        for i, (spk, text) in enumerate(rec["segments"]):
            clip, rate = speak(voices[spk], text)
            clip = trim(resample(clip, rate))
            if prev is not None:
                gap = PAUSE_SWAP if spk != prev else PAUSE_SAME
                pieces.append(np.zeros(int(gap * RATE), dtype=np.float32)); t += gap
            dur = len(clip) / RATE
            segs.append({"start": round(t, 3), "end": round(t + dur, 3)})
            pieces.append(clip); t += dur; prev = spk
        pieces.append(np.zeros(int(TAIL * RATE), dtype=np.float32)); t += TAIL
        sig = np.concatenate(pieces)
        peak = float(np.abs(sig).max()) or 1.0
        sig = sig / peak * 0.89                      # normalise loudness a little so recordings sit at similar levels
        with tempfile.TemporaryDirectory() as tmp:
            wav_path = Path(tmp) / "mix.wav"
            with wave.open(str(wav_path), "wb") as wf:
                wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(RATE)
                wf.writeframes((np.clip(sig, -1, 1) * 32767).astype(np.int16).tobytes())
            encode(wav_path, AUDIO / f"{rec['id']}.m4a")
        # waveform peaks measured from the real signal (RMS per slice, scaled 0..1)
        chunks = np.array_split(sig, PEAKS)
        rms = np.array([float(np.sqrt(np.mean(c ** 2))) if len(c) else 0.0 for c in chunks])
        rms = rms / (rms.max() or 1.0)
        timings[rec["id"]] = {"durationS": round(len(sig) / RATE, 3), "segments": segs, "peaks": [round(float(v), 3) for v in rms],
                              "speakers": {k: VOICES[k] for k in {s for s, _ in rec["segments"]}}}
        print(f"{rec['id']}  {len(sig)/RATE:6.1f}s  {len(segs)} segments  {rec['title'][:50]}")
    TIMINGS.write_text(json.dumps(timings, indent=1))
    print(f"Wrote {TIMINGS.relative_to(ROOT.parent)} and audio in {AUDIO.relative_to(ROOT.parent)}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
