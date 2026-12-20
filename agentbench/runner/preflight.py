"""Stage 0 preflight. Detects harnesses and prints blockers. Executes NOTHING that calls a model
and never prints credentials. Usage: python runner/preflight.py"""
import json, shutil, subprocess

def version(exe):
    p = subprocess.run([exe, "--version"], capture_output=True, text=True, timeout=20)
    return p.stdout.strip() or p.stderr.strip()

def main():
    report = {}
    for name in ("claude", "codex"):
        path = shutil.which(name)
        report[name] = ({"installed": True, "path": path, "version": version(path),
                         "executed_a_benchmark_run": False} if path else
                        {"installed": False, "blocker": f"`{name}` CLI not found on PATH"})
    report["docker"] = {"cli": bool(shutil.which("docker")),
                        "daemon": subprocess.run(["docker", "info"], capture_output=True).returncode == 0
                        if shutil.which("docker") else False}
    print(json.dumps(report, indent=2))

if __name__ == "__main__": main()
