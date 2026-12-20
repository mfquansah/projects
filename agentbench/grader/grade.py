"""Independent deterministic grader. Never asks the agent whether it passed.
Usage: python grader/grade.py TASK_ID WORKSPACE_DIR [--out grade.json]
Only the declared deliverable is copied into a scratch dir with the hidden tests; protected
files are compared by SHA-256 against the pristine fixture.
LIMITATION: candidate code runs in a subprocess (clean env, timeout), not yet in a
network-isolated container. Do not grade untrusted output outside a throwaway environment.
"""
import hashlib, json, os, shutil, subprocess, sys, tempfile, xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GRADER_VERSION = "0.1.0"

def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def grade(task_id, workspace, timeout=60):
    spec = json.loads((ROOT / "benchmarks/specs" / f"{task_id}.json").read_text())
    ws = Path(workspace).resolve()
    fixture = ROOT / spec["agent_visible_dir"]
    res = {"task_id": task_id, "grader_version": GRADER_VERSION, "checks": {}, "tests": None,
           "success": None, "error": None}
    deliverable = ws / spec["deliverable"]
    if not deliverable.is_file() or deliverable.is_symlink():
        res["checks"]["deliverable_present"] = "fail"
        res.update(success=False, error="deliverable missing or symlink")
        return res
    res["checks"]["deliverable_present"] = "pass"
    prot = all((ws / f).is_file() and not (ws / f).is_symlink() and sha(ws / f) == sha(fixture / f)
               for f in spec["protected_files"])
    res["checks"]["protected_files_unchanged"] = "pass" if prot else "fail"
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        (tmp / "src").mkdir()
        shutil.copyfile(deliverable, tmp / "src" / deliverable.name)
        (tmp / "conftest.py").write_text("import sys,pathlib\nsys.path.insert(0,str(pathlib.Path(__file__).parent/'src'))\n")
        for t in (ROOT / "grader" / task_id / "hidden").glob("test_*.py"):
            shutil.copyfile(t, tmp / t.name)
        env = {"PATH": os.environ.get("PATH", ""), "PYTHONDONTWRITEBYTECODE": "1"}
        try:
            subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider",
                            "--junitxml=report.xml", "."], cwd=tmp, env=env,
                           capture_output=True, text=True, timeout=timeout)
        except subprocess.TimeoutExpired:
            res.update(success=False, error="grader timeout"); return res
        rep = tmp / "report.xml"
        if not rep.exists():
            res.update(success=None, error="no test report produced (ungradeable)"); return res
        cases = ET.parse(rep).getroot().iter("testcase")
        per = {}
        for c in cases:
            bad = c.find("failure") is not None or c.find("error") is not None
            per[c.get("name")] = "fail" if bad else "pass"
    executed, passed = len(per), sum(v == "pass" for v in per.values())
    res["tests"] = {"executed": executed, "passed": passed, "per_test": per,
                    "score": passed / executed if executed else None}
    res["checks"]["hidden_tests_all"] = "pass" if executed and passed == executed else "fail"
    res["checks"]["signature"] = per.get("test_signature", "fail")
    spec_ok = all(res["checks"].get(c) == "pass" for c in spec["mandatory_checks"])
    res["success"] = bool(spec_ok)
    return res

if __name__ == "__main__":
    out = json.dumps(grade(sys.argv[1], sys.argv[2]), indent=2)
    if "--out" in sys.argv: Path(sys.argv[sys.argv.index("--out") + 1]).write_text(out)
    print(out)
