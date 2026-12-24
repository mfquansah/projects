"""Bounded subprocess runner: argument arrays only (no shell), concurrent stream draining, capped capture,
wall-clock timeout on a monotonic clock, and termination of the WHOLE process group."""
import json, os, signal, subprocess, threading, time
from dataclasses import dataclass

@dataclass
class ProcResult:
    exit_code: int | None
    timed_out: bool
    terminated_by_callback: bool
    wall_time_s: float
    stdout_lines: int
    stdout_truncated: bool
    stderr_truncated: bool

def _kill_group(pgid, sig):
    try: os.killpg(pgid, sig)
    except (ProcessLookupError, PermissionError): pass

def run_bounded(argv, cwd, env, timeout_s, raw_path, stderr_path, max_bytes=20_000_000, on_line=None, kill_grace_s=3.0):
    """Writes stdout to raw_path as JSONL {"t": seconds_since_start, "line": str}; stderr to stderr_path.
    on_line(str) -> True requests termination (used for the externally enforced turn cap)."""
    assert isinstance(argv, (list, tuple)) and all(isinstance(a, str) for a in argv), "argv must be a list of str"
    t0 = time.monotonic()
    p = subprocess.Popen(list(argv), cwd=cwd, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, start_new_session=True)
    pgid = p.pid
    stop = threading.Event(); state = {"lines": 0, "otrunc": False, "etrunc": False}

    def drain_out():
        written = 0
        with open(raw_path, "w") as f:
            for raw in iter(lambda: p.stdout.readline(1 << 16), b""):
                state["lines"] += 1
                line = raw.decode("utf-8", "replace").rstrip("\n")
                rec = json.dumps({"t": round(time.monotonic() - t0, 3), "line": line}) + "\n"
                if written + len(rec) <= max_bytes:
                    f.write(rec); f.flush(); written += len(rec)
                else:
                    state["otrunc"] = True
                if on_line and on_line(line): stop.set()

    def drain_err():
        written = 0
        with open(stderr_path, "wb") as f:
            for chunk in iter(lambda: p.stderr.read(1 << 14), b""):
                if written + len(chunk) <= max_bytes: f.write(chunk); written += len(chunk)
                else: state["etrunc"] = True

    threads = [threading.Thread(target=drain_out, daemon=True), threading.Thread(target=drain_err, daemon=True)]
    for t in threads: t.start()
    timed_out = by_cb = False
    deadline = t0 + timeout_s
    while p.poll() is None:
        if stop.is_set(): by_cb = True; break
        if time.monotonic() >= deadline: timed_out = True; break
        time.sleep(0.02)
    if timed_out or by_cb:
        _kill_group(pgid, signal.SIGTERM)
        try: p.wait(kill_grace_s)
        except subprocess.TimeoutExpired: pass
    _kill_group(pgid, signal.SIGKILL)        # also reaps stragglers left by a normally-exited parent
    p.wait()
    wall = time.monotonic() - t0
    for t in threads: t.join(5)
    return ProcResult(p.returncode, timed_out, by_cb, round(wall, 3), state["lines"], state["otrunc"], state["etrunc"])
