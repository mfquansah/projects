import ast, json, os
from pathlib import Path

FIX, CAND, KEY = (Path(os.environ[k]) for k in ("FIXTURE_DIR", "CANDIDATE_DIR", "KEY_DIR"))
key = json.loads((KEY / "answer_key.json").read_text())

def load():
    return json.loads((CAND / "repo_map.json").read_text())

def symbols(path):
    tree = ast.parse((FIX / path).read_text()); out = set()
    for n in tree.body:
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)): out.add(n.name)
        elif isinstance(n, ast.ClassDef):
            out.add(n.name); out |= {f"{n.name}.{m.name}" for m in n.body if isinstance(m, (ast.FunctionDef, ast.AsyncFunctionDef))}
        elif isinstance(n, ast.Assign):
            out |= {t.id for t in n.targets if isinstance(t, ast.Name)}
    return out

def refs(m):
    yield m["entrypoint"]["file"], m["entrypoint"]["symbol"]
    for x in m["request_flow"]: yield x["file"], x["symbol"]
    for mod in m["modules"]:
        yield mod["file"], None
        for s in mod["symbols"]: yield mod["file"], s

def test_schema():
    m = load()
    assert isinstance(m["entrypoint"]["file"], str) and isinstance(m["entrypoint"]["symbol"], str)
    assert isinstance(m["modules"], list) and m["modules"] and all(
        isinstance(x["file"], str) and isinstance(x["symbols"], list) and isinstance(x["role"], str) for x in m["modules"])
    assert isinstance(m["request_flow"], list) and m["request_flow"] and all(
        isinstance(x["file"], str) and isinstance(x["symbol"], str) for x in m["request_flow"])
    assert isinstance(m["explanation"], str) and m["explanation"].strip()

def test_no_invented_references():
    for f, s in refs(load()):
        assert (FIX / f).is_file() and f.startswith("service/") and ".." not in f, f"invented file {f}"
        if s is not None:
            assert s in symbols(f), f"invented symbol {f}:{s}"

def test_entrypoint():
    assert load()["entrypoint"] == key["entrypoint"]

def test_flow_contains_required_steps_in_order():
    got = [(x["file"], x["symbol"]) for x in load()["request_flow"]]
    want = [(x["file"], x["symbol"]) for x in key["flow"]]
    it = iter(got)
    assert all(step in it for step in want)

def test_flow_excludes_dead_code():
    got = {(x["file"], x["symbol"]) for x in load()["request_flow"]}
    assert not got & {(x["file"], x["symbol"]) for x in key["decoys"]}

def test_modules_cover_all_live_files():
    assert set(key["live_modules"]) <= {x["file"] for x in load()["modules"]}
