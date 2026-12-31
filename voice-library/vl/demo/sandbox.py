"""One visitor's private copy of the sample library.

A sandbox is a folder `<root>/<id>/` with its own copy of the seed database and the seed audio (hard links where
possible, so a sample deleted in one sandbox never touches another's). Deleting the folder removes everything.
"""
from __future__ import annotations

import os
import re
import shutil
import sqlite3
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path

from vl.db import make_session_factory

ID_RE = re.compile(r"^[0-9a-f]{32}$")


@dataclass
class Sandbox:
    id: str
    dir: Path
    app: object = None
    policy: object = None
    manager: object = None
    last_seen: float = field(default_factory=time.time)

    @property
    def audio_dir(self) -> Path:
        return self.dir / "audio"


def copy_seed(seed_dir: Path, dest: Path) -> None:
    """Copy the seed database and audio into `dest`, and point the database's file paths at the copies."""
    seed_dir, dest = Path(seed_dir).resolve(), Path(dest).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    audio = dest / "audio"
    audio.mkdir(exist_ok=True)
    src_audio = seed_dir / "audio"
    if src_audio.is_dir():
        for f in src_audio.iterdir():
            if f.is_file():
                target = audio / f.name
                try:
                    os.link(f, target)
                except OSError:
                    shutil.copy2(f, target)
    shutil.copy2(seed_dir / "library.db", dest / "library.db")
    con = sqlite3.connect(dest / "library.db")
    try:
        # the seed's file paths point at the seed folder; point them at this sandbox's copies
        for nid, path in con.execute("SELECT id, path FROM notes").fetchall():
            con.execute("UPDATE notes SET path = ? WHERE id = ?", (str(audio / Path(path).name), nid))
        con.commit()
    finally:
        con.close()


def make_factory(sandbox_dir: Path):
    return make_session_factory(Path(sandbox_dir) / "library.db")


class SandboxStore:
    """Creates, finds, expires and deletes sandboxes. `build(sandbox)` attaches the app and import manager."""

    def __init__(self, root: Path, seed_dir: Path, build, ttl_min: float, max_live: int) -> None:
        self.root, self.seed, self._build = Path(root), Path(seed_dir), build
        self.ttl_s, self.max_live = ttl_min * 60, max_live
        self._live: dict[str, Sandbox] = {}
        self._lock = threading.RLock()
        self.root.mkdir(parents=True, exist_ok=True)
        self.wipe_all()   # a restart starts clean: nothing from before is kept

    def wipe_all(self) -> None:
        for child in self.root.iterdir():
            if child.is_dir() and ID_RE.match(child.name):
                shutil.rmtree(child, ignore_errors=True)

    def create(self, sid: str | None = None) -> Sandbox:
        import uuid
        sid = sid or uuid.uuid4().hex
        with self._lock:
            self._evict_if_full()
            box = Sandbox(sid, self.root / sid)
            copy_seed(self.seed, box.dir)
            self._build(box)
            self._live[sid] = box
            return box

    def get(self, sid: str | None) -> Sandbox | None:
        if not sid or not ID_RE.match(sid):
            return None
        with self._lock:
            box = self._live.get(sid)
            if box is None:
                return None
            if time.time() - box.last_seen > self.ttl_s:
                self.delete(sid)
                return None
            box.last_seen = time.time()
            return box

    def delete(self, sid: str) -> None:
        with self._lock:
            self._live.pop(sid, None)
        if ID_RE.match(sid):
            shutil.rmtree(self.root / sid, ignore_errors=True)

    def reset(self, sid: str) -> Sandbox:
        self.delete(sid)
        return self.create(sid)

    def sweep(self) -> int:
        """Delete every sandbox idle longer than the TTL. Returns how many."""
        now, gone = time.time(), 0
        with self._lock:
            for sid, box in list(self._live.items()):
                if now - box.last_seen > self.ttl_s:
                    self.delete(sid)
                    gone += 1
        return gone

    def count(self) -> int:
        return len(self._live)

    def _evict_if_full(self) -> None:
        while len(self._live) >= self.max_live:
            oldest = min(self._live.values(), key=lambda b: b.last_seen)
            self.delete(oldest.id)
