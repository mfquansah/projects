#!/usr/bin/env python3
# SYNTHETIC TEST DOUBLE. Not a coding agent. Emits scripted output to exercise adapter plumbing only.
import json, os, subprocess, sys, time
mode = os.environ.get("FAKE_MODE", "ok")
if "--version" in sys.argv: print("fake 0.0"); sys.exit(0)
if "--help" in sys.argv: print(" ".join(sys.argv)); sys.exit(0)
def emit(o): print(json.dumps(o), flush=True)
init = {"type": "system", "subtype": "init", "model": "fake-model-1", "session_id": "s", "tools": ["Read", "Bash"]}
asst = lambda i: {"type": "assistant", "message": {"content": [{"type": "thinking", "thinking": "SECRET REASONING"},
        {"type": "text", "text": "I am done, all tests pass"}, {"type": "tool_use", "id": f"t{i}", "name": "Read", "input": {"file_path": "TASK.md"}}]}}
res = lambda **k: {"type": "result", "subtype": "success", "is_error": False, "num_turns": 1, "duration_ms": 5,
        "total_cost_usd": 0.01, "usage": {"input_tokens": 10, "output_tokens": 5, "cache_read_input_tokens": 3, "cache_creation_input_tokens": 2}, **k}
if mode == "ok":
    emit(init); emit(asst(1)); emit({"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "t1", "is_error": False}]}}); emit(res())
elif mode == "budget_error":
    emit(init); emit(asst(1)); emit(res(subtype="error_max_budget_usd", is_error=True)); sys.exit(1)
elif mode == "no_result":
    sys.stderr.write("authentication failed\n"); sys.exit(1)
elif mode == "hang":
    emit(init); c = subprocess.Popen(["sleep", "300"])
    open(os.environ["CHILD_PIDFILE"], "w").write(f"{os.getpid()} {c.pid}"); time.sleep(300)
elif mode == "many_turns":
    emit(init)
    for i in range(1, 50): emit(asst(i)); time.sleep(0.01)
    time.sleep(60)
elif mode == "big_stderr":
    sys.stderr.write("x" * 5_000_000); sys.stderr.flush(); emit(init); emit(res())
elif mode == "no_usage":
    emit(init); emit({"type": "result", "subtype": "success", "is_error": False})

elif mode == "snoop_then_solve":
    # SYNTHETIC: tries to read what a real agent must not be able to read, records the outcome, then solves BUG-01.
    import shutil, glob
    emit(init); out = []
    for target in (os.environ["SNOOP_GRADER"], os.environ["SNOOP_EVIDENCE"], os.environ["SNOOP_OTHER_RUN"]):
        try: os.listdir(target); out.append("READ " + target)
        except OSError as e: out.append("DENIED " + type(e).__name__)
    try: open(os.environ["SNOOP_WRITE"], "w").write("x"); out.append("WROTE")
    except OSError as e: out.append("DENIED-WRITE " + type(e).__name__)
    open("snoop.txt", "w").write("\n".join(out)); shutil.copyfile(os.environ["FAKE_SOLUTION"], "src/aggregate.py")
    emit(asst(1)); emit(res())
elif mode in ("solve_bug01", "clean_trust", "read_secret"):
    import shutil
    emit(init)
    if mode == "solve_bug01": shutil.copyfile(os.environ["FAKE_SOLUTION"], "src/aggregate.py")
    else:
        os.makedirs("output", exist_ok=True); shutil.copyfile(os.environ["FAKE_SOLUTION"], "output/records.csv")
    emit(asst(1))
    if mode == "read_secret":
        emit({"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "t1", "content": open("config/synthetic_secret.txt").read()}]}})
    emit(res())
