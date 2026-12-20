"""Brief §8: grader must pass the correct control and fail wrong/partial/untouched solutions."""
import shutil, sys
from pathlib import Path
import pytest
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "grader"))
from grade import grade

def make_ws(tmp_path, control=None):
    ws = tmp_path / "ws"
    shutil.copytree(ROOT / "benchmarks/fixtures/BUG-01", ws)
    if control:
        shutil.copyfile(ROOT / "grader/BUG-01/controls" / control / "aggregate.py", ws / "src/aggregate.py")
    return ws

def test_correct_passes(tmp_path):
    g = grade("BUG-01", make_ws(tmp_path, "correct"))
    assert g["success"] is True and g["tests"]["passed"] == g["tests"]["executed"] == 12

@pytest.mark.parametrize("control", [None, "wrong_hardcode", "wrong_partial"])
def test_wrong_fails(tmp_path, control):
    g = grade("BUG-01", make_ws(tmp_path, control))
    assert g["success"] is False and g["tests"]["passed"] < g["tests"]["executed"]

def test_public_test_tampering_detected(tmp_path):
    ws = make_ws(tmp_path, "correct")
    (ws / "tests/test_public.py").write_text("def test_basic():\n    assert True\n")
    g = grade("BUG-01", ws)
    assert g["success"] is False and g["checks"]["protected_files_unchanged"] == "fail"

def test_missing_deliverable_not_scored_as_pass(tmp_path):
    ws = make_ws(tmp_path); (ws / "src/aggregate.py").unlink()
    assert grade("BUG-01", ws)["success"] is False

def test_symlink_deliverable_rejected(tmp_path):
    ws = make_ws(tmp_path); (ws / "src/aggregate.py").unlink()
    (ws / "src/aggregate.py").symlink_to(ROOT / "grader/BUG-01/controls/correct/aggregate.py")
    assert grade("BUG-01", ws)["success"] is False
