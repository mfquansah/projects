import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

from build_seed import build_seed  # noqa: E402
from vl.demo.sandbox import copy_seed  # noqa: E402
from tests.conftest import FakeEmbedder  # noqa: E402


def test_seed_has_every_sample_searchable_and_sandbox_copy_repoints_the_files(tmp_path):
    n = build_seed(tmp_path / "seed", ROOT / "demo" / "content", ROOT / "demo" / "public" / "audio", FakeEmbedder())
    assert n == 11
    copy_seed(tmp_path / "seed", tmp_path / "box")
    con = sqlite3.connect(tmp_path / "box" / "library.db")
    paths = [r[0] for r in con.execute("SELECT path FROM notes")]
    assert len(paths) == 11 and all(Path(p).is_file() and str(tmp_path / "box" / "audio") in p for p in paths)
    assert con.execute("SELECT count(*) FROM notes_fts WHERE notes_fts MATCH 'solar'").fetchone()[0] >= 1
    assert con.execute("SELECT count(*) FROM embeddings").fetchone()[0] == 11
