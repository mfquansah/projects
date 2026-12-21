"""Limits and the Claude spending cap for the public demo. Everything is configurable by environment variable.

Nothing here logs audio, file names or transcripts.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import subprocess
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path

from fastapi import HTTPException

from vl.enrich.llm import EnrichmentResult


def _env(name: str, default, cast=float):
    try:
        return cast(os.environ[name])
    except (KeyError, ValueError):
        return default


@dataclass
class DemoConfig:
    max_seconds: float = 120.0          # per file
    max_files: int = 3                  # per upload
    max_uploads: int = 8                # per visitor
    max_bytes: int = 15 * 1024 ** 2     # per file
    ttl_min: float = 60.0               # idle time before a visitor's data is deleted
    queue_cap: int = 6                  # files waiting or being processed, across all visitors
    new_visitors_per_hour: int = 6      # per IP address
    max_live: int = 10                  # visitors kept in memory at once
    claude_usd_per_day: float = 1.0
    price_in_per_mtok: float = 1.0      # USD, used only to estimate the day's spend
    price_out_per_mtok: float = 5.0
    repo_url: str = ""                  # shown in the demo banner so people can fork and run their own
    allowed_hosts: list[str] = field(default_factory=lambda: ["localhost", "127.0.0.1", "testserver", "*.hf.space"])

    @classmethod
    def from_env(cls) -> "DemoConfig":
        d = cls()
        return cls(
            max_seconds=_env("DEMO_MAX_SECONDS", d.max_seconds), max_files=_env("DEMO_MAX_FILES", d.max_files, int),
            max_uploads=_env("DEMO_MAX_UPLOADS", d.max_uploads, int), max_bytes=int(_env("DEMO_MAX_MB", 15.0) * 1024 ** 2),
            ttl_min=_env("DEMO_TTL_MIN", d.ttl_min), queue_cap=_env("DEMO_QUEUE_CAP", d.queue_cap, int),
            new_visitors_per_hour=_env("DEMO_NEW_VISITORS_PER_HOUR", d.new_visitors_per_hour, int),
            max_live=_env("DEMO_MAX_LIVE", d.max_live, int), claude_usd_per_day=_env("DEMO_CLAUDE_USD_PER_DAY", d.claude_usd_per_day),
            price_in_per_mtok=_env("DEMO_PRICE_IN_PER_MTOK", d.price_in_per_mtok),
            price_out_per_mtok=_env("DEMO_PRICE_OUT_PER_MTOK", d.price_out_per_mtok),
            repo_url=os.environ.get("DEMO_REPO_URL", ""),
            allowed_hosts=[h.strip() for h in os.environ.get("DEMO_ALLOWED_HOSTS", ",".join(d.allowed_hosts)).split(",") if h.strip()])

    def public(self) -> dict:
        """What the page is told, so it can show the limits."""
        return {"max_seconds": self.max_seconds, "max_files": self.max_files, "max_uploads": self.max_uploads,
                "max_mb": round(self.max_bytes / 1024 ** 2), "ttl_min": self.ttl_min, "repo_url": self.repo_url}


def probe_seconds(path: Path) -> float | None:
    """Length of an audio file: mutagen if installed, else ffprobe, else None (unknown)."""
    try:
        from mutagen import File
        audio = File(path)
        if audio is not None and audio.info is not None:
            return float(audio.info.length)
    except Exception:  # noqa: BLE001
        pass
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                             capture_output=True, text=True, timeout=20)
        return float(out.stdout.strip()) if out.returncode == 0 and out.stdout.strip() else None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


class Pending:
    """How many files are waiting or being processed across every visitor (the demo has one transcriber)."""

    def __init__(self, cap: int) -> None:
        self.cap, self._n, self._lock = cap, 0, threading.Lock()

    @property
    def count(self) -> int:
        return self._n

    def reserve(self, n: int) -> bool:
        with self._lock:
            if self._n + n > self.cap:
                return False
            self._n += n
            return True

    def release(self, n: int = 1) -> None:
        with self._lock:
            self._n = max(0, self._n - n)


class UploadPolicy:
    """One visitor's upload rules; passed to create_app(upload_policy=...)."""

    def __init__(self, cfg: DemoConfig, pending: Pending) -> None:
        self.cfg, self.pending = cfg, pending
        self.max_files, self.max_bytes = cfg.max_files, cfg.max_bytes
        self.uploads = 0
        self._held = 0   # queue slots reserved by check_batch until accepted() or abandoned()

    def check_batch(self, n: int) -> None:
        if self.uploads >= self.cfg.max_uploads:
            raise HTTPException(429, f"You've used all {self.cfg.max_uploads} uploads for this demo session. Use \"Start over\" to reset it.")
        if not self.pending.reserve(n):
            raise HTTPException(429, "The demo is busy processing other people's recordings. Please try again in a minute or two.")
        self._held = n

    def check_file(self, path: Path) -> str | None:
        secs = probe_seconds(path)
        if secs is not None and secs > self.cfg.max_seconds + 0.5:
            return f"Longer than the demo allows ({self.cfg.max_seconds / 60:g} minutes). Try a shorter clip."
        return None

    def accepted(self, n: int) -> None:
        held, self._held = self._held, 0
        if held > n:                      # some files were rejected after reserving: give those slots back
            self.pending.release(held - n)
        self.uploads += 1

    def abandoned(self) -> None:
        held, self._held = self._held, 0
        if held:
            self.pending.release(held)


class ClaudeBudget:
    """Estimated Claude spend for today, kept in a small JSON file (no content, only a date and a number)."""

    def __init__(self, path: Path, cfg: DemoConfig) -> None:
        self.path, self.cfg, self._lock = Path(path), cfg, threading.Lock()

    def _load(self) -> dict:
        today = dt.date.today().isoformat()
        try:
            data = json.loads(self.path.read_text())
            if data.get("day") == today:
                return data
        except (OSError, ValueError):
            pass
        return {"day": today, "usd": 0.0}

    def spent(self) -> float:
        with self._lock:
            return float(self._load()["usd"])

    def exhausted(self) -> bool:
        return self.spent() >= self.cfg.claude_usd_per_day

    def add(self, input_tokens: int, output_tokens: int) -> None:
        cost = (input_tokens * self.cfg.price_in_per_mtok + output_tokens * self.cfg.price_out_per_mtok) / 1e6
        with self._lock:
            data = self._load()
            data["usd"] = float(data["usd"]) + cost
            try:
                self.path.parent.mkdir(parents=True, exist_ok=True)
                self.path.write_text(json.dumps(data))
            except OSError:
                pass


class CappedEnricher:
    """Claude writes titles and summaries until today's cap is reached; after that a plain title from the first words.

    `inner` must record its usage in `meter` (the same UsageMeter it was built with).
    """
    PLAIN = "plain"

    def __init__(self, inner, budget: ClaudeBudget, meter) -> None:
        self.inner, self.budget, self.meter = inner, budget, meter
        self.model_version = getattr(inner, "model_version", "claude")
        self._lock = threading.Lock()

    def enrich(self, transcript, categories, recorded_at):
        if self.budget.exhausted():
            return self.plain(transcript)
        with self._lock:                  # one Claude call at a time, so the usage delta is exactly this call's
            before = self.meter.snapshot()
            try:
                return self.inner.enrich(transcript, categories, recorded_at)
            finally:
                after = self.meter.snapshot()
                self.budget.add(after["input_tokens"] - before["input_tokens"], after["output_tokens"] - before["output_tokens"])

    @classmethod
    def plain(cls, transcript: str) -> EnrichmentResult:
        words = transcript.split()
        if not words:
            return EnrichmentResult(title="Untitled recording", summary="No speech detected.", category="Other",
                                    junk_score=0.7, model_version=cls.PLAIN)
        title = " ".join(words[:7]).strip(" ,.;:-") + ("…" if len(words) > 7 else "")
        summary = " ".join(words[:30]) + ("…" if len(words) > 30 else "")
        return EnrichmentResult(title=title[:1].upper() + title[1:], summary=summary,
                                category="Other", model_version=cls.PLAIN)


class SharedModels:
    """Wrap the heavy models so each runs one call at a time across every visitor (they aren't thread-safe and the CPU is
    small). Each model has its own lock, so a search's quick embedding never waits behind a minute of transcription."""

    def __init__(self, transcriber, embedder, tagger) -> None:
        self.transcriber = _Locked(transcriber, "transcribe")
        self.embedder = _Locked(embedder, "embed")
        self.tagger = _Locked(tagger, "tag") if tagger is not None else None


class _Locked:
    def __init__(self, inner, method: str) -> None:
        self._inner, self._method, self._lock = inner, method, threading.Lock()
        self.model_version = getattr(inner, "model_version", "")

    def __getattr__(self, name):
        return getattr(self._inner, name)

    def _call(self, *a, **kw):
        with self._lock:
            return getattr(self._inner, self._method)(*a, **kw)

    def transcribe(self, *a, **kw):
        return self._call(*a, **kw)

    embed = tag = transcribe


class CappedQuery:
    """Wraps the question parser or reranker so searches stop calling Claude when today's cap is reached
    (the app then falls back to plain local search). Cost is estimated: a typical call is about 900 tokens in, 200 out."""

    def __init__(self, inner, budget: ClaudeBudget, est_in: int = 900, est_out: int = 200) -> None:
        self._inner, self._budget, self._in, self._out = inner, budget, est_in, est_out

    def _guard(self):
        if self._budget.exhausted():
            raise RuntimeError("Claude's daily budget for the demo is used up")
        self._budget.add(self._in, self._out)

    def parse(self, *a, **kw):
        self._guard()
        return self._inner.parse(*a, **kw)

    def rerank(self, *a, **kw):
        self._guard()
        return self._inner.rerank(*a, **kw)
