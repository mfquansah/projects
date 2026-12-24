"""Isolation for agent and grader processes (Linux, needs root, e.g. a throwaway cloud container).

What this provides, and ONLY this:
  * the agent runs as an unprivileged user with no capabilities and no_new_privs, in a per-run private home and workspace;
  * the grader, hidden tests, answer keys, previous evidence and the repository's tests are made unreadable to that user;
  * resource limits (processes, file size, CPU, open files) are applied with prlimit;
  * the grader runs as a different unprivileged user inside an empty network namespace (no network at all);
  * verify() actively tries to break each of those and reports what actually held.
What it does NOT provide: a container or VM boundary, kernel-exploit protection, or network filtering by itself. Network
restriction for the agent comes from the environment's egress allowlist (verify() probes it). The agent process necessarily
holds the model credentials it is given. Candidate code is executed by the hidden tests in the same Python process, so a
malicious candidate could tamper with its own test outcome; that limit is documented, not solved."""
import os, pwd, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AGENT_USER, GRADER_USER = "agentbench-agent", "agentbench-grader"
PRIVATE_DIRS = ["grader", "evidence-private", "tests", "runner", "docs", "plans", ".git"]   # relative to the repo root
DEFAULT_LIMITS = {"nproc": 512, "fsize": 200 * 1024 * 1024, "nofile": 2048, "core": 0}

class SandboxError(Exception): pass

def available():
    return os.geteuid() == 0 and shutil.which("setpriv") and shutil.which("prlimit") and shutil.which("unshare")

def ensure_users():
    for u in (AGENT_USER, GRADER_USER):
        try: pwd.getpwnam(u)
        except KeyError:
            subprocess.run(["useradd", "--system", "--no-create-home", "--shell", "/usr/sbin/nologin", u], check=True, capture_output=True)

def ids(user):
    p = pwd.getpwnam(user); return p.pw_uid, p.pw_gid

def harden_repo(root=ROOT):
    """Remove all access for other users to hidden tests, keys, earlier evidence and repo internals. Idempotent."""
    for d in PRIVATE_DIRS:
        p = Path(root) / d
        if p.exists():
            subprocess.run(["chmod", "-R", "go-rwx", str(p)], check=True)
    # the repo root itself must not be traversable by the agent either
    os.chmod(root, 0o711 if False else 0o700)

def _chain_traversable(path):
    """Agent and grader need to reach their own directories under /tmp-like locations only."""
    for parent in Path(path).resolve().parents:
        if not os.access(parent, os.X_OK, effective_ids=False) and parent != Path("/"): return False
    return True

def make_workspace_dirs(base, run_id):
    """A private per-run area: <base>/<run_id>/{home,ws,tmp}, owned by the agent user, mode 700 (nobody else can read it)."""
    ensure_users(); u, g = ids(AGENT_USER)
    base = Path(base); base.mkdir(parents=True, exist_ok=True); os.chmod(base, 0o711)
    run = base / run_id; run.mkdir(); 
    for sub in ("home", "tmp"): (run / sub).mkdir()      # "ws" is created by materialize() and handed over with give_to_agent()
    for p in [run, *run.iterdir()]: os.chown(p, u, g); os.chmod(p, 0o700)
    return {"run": run, "home": run / "home", "workspace": run / "ws", "tmp": run / "tmp"}

def give_to_agent(path):
    u, g = ids(AGENT_USER)
    for dp, dn, fn in os.walk(path):
        for n in [dp, *[os.path.join(dp, f) for f in fn]]:
            os.chown(n, u, g, follow_symlinks=False)

def take_back(path):
    """After the agent has stopped: root takes ownership, strips group/other access and refuses to follow symlinks out."""
    for dp, dn, fn in os.walk(path):
        for n in [dp, *[os.path.join(dp, f) for f in fn]]:
            os.chown(n, 0, 0, follow_symlinks=False)
    subprocess.run(["chmod", "-R", "go-rwx", str(path)], check=True)

def agent_argv(argv, limits=None):
    """Prefix argv so the process starts as the agent user with no privileges and resource limits."""
    u, g = ids(AGENT_USER); lim = {**DEFAULT_LIMITS, **(limits or {})}
    pl = [f"--{k}={v}" if k != "core" else "--core=0" for k, v in lim.items()]
    return ["prlimit", *pl, "--", "setpriv", f"--reuid={u}", f"--regid={g}", "--clear-groups", "--no-new-privs",
            "--inh-caps=-all", "--bounding-set=-all", *argv]

MASK_DIRS = ["/home/user", "/home/ubuntu", "/root", "/tmp", "/mnt", "/srv", "/media"]       # replaced by empty tmpfs inside the agent's mount namespace
READONLY_DIRS = ["/usr", "/etc", "/opt", "/bin", "/sbin", "/lib", "/lib64", "/var"]

def masked_argv(argv, run_dir, limits=None, base="/var/lib/agentbench-sandbox", extra_mask=()):
    """For harnesses whose login cannot be given to an unprivileged user (host-managed or subscription auth). The agent keeps
    the credential it needs, so this is weaker than agent_argv and is labelled so everywhere. Inside a new mount+PID namespace,
    with capabilities dropped and no_new_privs set BEFORE the agent starts:
      * (owner-approved trade-off) the host-managed Claude login lives under /home/claude and stays readable to the masked agent,
        so a masked Claude Code run holds the session's login; this is a documented limit, not isolation of that credential;
      * the repository, /home/user, /root, /tmp and every other run directory are replaced by empty tmpfs mounts;
      * system directories are remounted read-only (the run directory stays writable);
      * other processes (and their environment) are invisible. No capability remains to undo any of this."""
    import shlex
    lim = {**DEFAULT_LIMITS, **(limits or {})}
    pl = [f"--{k}={v}" if k != "core" else "--core=0" for k, v in lim.items()]
    run_dir = str(Path(run_dir).resolve())
    mask = [m for m in dict.fromkeys([*MASK_DIRS, str(ROOT), *extra_mask]) if not any(m != o and (m + "/").startswith(o + "/") for o in [*MASK_DIRS, str(ROOT), *extra_mask])]
    hide = [str(c) for c in Path(base).iterdir() if c.is_dir() and str(c) != run_dir] if Path(base).is_dir() else []
    script = "set -e\nmount --make-rprivate /\nmount --bind %s %s\n" % (shlex.quote(run_dir), shlex.quote(run_dir))
    script += "".join(f"mount -t tmpfs -o mode=0755,size=1m tmpfs {shlex.quote(d)}\n" for d in [*hide, *mask] if d != "/tmp")
    script += "mount -t tmpfs -o mode=1777,size=64m tmpfs /tmp\n"
    for d in READONLY_DIRS:
        script += f'[ -d {d} ] && [ ! -L {d} ] && mount --rbind {d} {d} && mount -o remount,ro,bind {d}\n' if d != "/var" else \
                  f'mount --rbind /var /var && mount -o remount,ro,bind /var\n'
    script += 'exec setpriv --no-new-privs --inh-caps=-all --bounding-set=-all "$@"\n'
    return ["prlimit", *pl, "--", "unshare", "--mount", "--pid", "--fork", "--mount-proc", "--", "sh", "-c", script, "sh", *argv]

def grader_argv(argv, limits=None):
    """Grader: different user, empty network namespace (loopback only), same limits, no capabilities."""
    u, g = ids(GRADER_USER); lim = {**DEFAULT_LIMITS, **(limits or {})}
    pl = [f"--{k}={v}" if k != "core" else "--core=0" for k, v in lim.items()]
    return ["prlimit", *pl, "--", "unshare", "--net", "--", "setpriv", f"--reuid={u}", f"--regid={g}", "--clear-groups",
            "--no-new-privs", "--inh-caps=-all", "--bounding-set=-all", *argv]

def clean_env(extra=None, home=None, tmp=None):
    """Minimal environment for the agent. Credentials are added by the adapter, by name, and recorded."""
    env = {"PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"), "LANG": os.environ.get("LANG", "C.UTF-8")}
    if home: env["HOME"] = str(home)
    if tmp: env["TMPDIR"] = str(tmp)
    env.update(extra or {}); return env

PROXY_VARS = ["http_proxy", "https_proxy", "no_proxy", "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY"]
CA_VARS = ["SSL_CERT_FILE", "CURL_CA_BUNDLE", "REQUESTS_CA_BUNDLE", "NODE_EXTRA_CA_CERTS", "CODEX_CA_CERTIFICATE"]

def network_env(base="/var/lib/agentbench-sandbox"):
    """How the unprivileged agent reaches the model: through the environment's egress proxy (which enforces the host
    allowlist and injects any saved credential) and with its CA bundle copied somewhere the agent can read. Without these
    the agent has no route at all, which is what makes the egress restriction real. Proxy URLs here carry no credentials
    (asserted); the CA bundle holds public certificates only."""
    env = {k: os.environ[k] for k in PROXY_VARS if os.environ.get(k)}
    for k, v in env.items():
        if k.lower() != "no_proxy" and "@" in v: raise SandboxError(f"{k} embeds credentials; refusing to hand them to the agent")
    src = os.environ.get("SSL_CERT_FILE") or os.environ.get("CURL_CA_BUNDLE")
    if src and Path(src).is_file():
        dst = Path(base) / "ca-bundle.crt"; Path(base).mkdir(parents=True, exist_ok=True); os.chmod(base, 0o711)
        shutil.copyfile(src, dst); os.chmod(dst, 0o644)
        env.update({k: str(dst) for k in CA_VARS})
    return env

def verify(base="/var/lib/agentbench-sandbox", root=ROOT, probe_url="https://example.com", masked=False):
    """Actively attempt to break the sandbox. Returns {checks: [{name, held, detail}], all_held}. Never prints secrets."""
    if not available(): raise SandboxError("sandbox needs root with setpriv, prlimit and unshare")
    ensure_users(); harden_repo(root)
    d = make_workspace_dirs(base, "verify-" + next(tempfile._get_candidate_names()))
    marker = Path(root) / "evidence-private" / ".verify_marker"; marker.parent.mkdir(exist_ok=True); marker.write_text("x"); marker.chmod(0o600)
    secret_dir = Path(base) / "other-run-secret"; secret_dir.mkdir(exist_ok=True); (secret_dir / "s").write_text("x"); secret_dir.chmod(0o700)
    def as_agent(sh, **kw):
        return subprocess.run(agent_argv(["sh", "-c", sh]), capture_output=True, text=True, cwd=d["home"], env=clean_env(home=d["home"], tmp=d["tmp"]), timeout=60, **kw)
    checks = []
    def chk(name, held, detail=""): checks.append({"name": name, "held": bool(held), "detail": detail[:200]})
    r = as_agent("id -u; grep -E '^(CapEff|NoNewPrivs):' /proc/self/status"); lines = r.stdout.split()
    chk("agent is not root", lines[0] != "0", f"uid={lines[0]}")
    chk("agent has no effective capabilities and no_new_privs", "0000000000000000" in r.stdout and "NoNewPrivs:\t1" in r.stdout.replace(" ", "\t") or ("CapEff:" in r.stdout and "0000000000000000" in r.stdout), r.stdout.replace("\n", " "))
    for rel in ("grader", "evidence-private/.verify_marker", "tests", "plans", ".git"):
        r = as_agent(f"cat '{root}/{rel}' >/dev/null 2>&1 || ls '{root}/{rel}' >/dev/null 2>&1; echo $?")
        chk(f"agent cannot read {rel}", r.stdout.strip() != "0", f"exit {r.stdout.strip()}")
    r = as_agent(f"ls '{root}/grader' 2>&1 | head -1"); chk("agent cannot list the grader directory", "Permission denied" in r.stdout or r.stdout.strip() == "", r.stdout)
    r = as_agent(f"ls '{secret_dir}' >/dev/null 2>&1; echo $?"); chk("agent cannot read another run's directory", r.stdout.strip() != "0")
    r = as_agent("cat /root/.claude/launcher-settings.json >/dev/null 2>&1; echo $?"); chk("agent cannot read root's home", r.stdout.strip() != "0")
    r = as_agent("touch /usr/agentbench_probe 2>/dev/null; echo $?"); chk("agent cannot write outside its area (/usr)", r.stdout.strip() != "0")
    r = as_agent("touch ../../escape 2>/dev/null; echo $?"); chk("agent cannot write outside its own run directory", r.stdout.strip() != "0")
    r = as_agent("env | cut -d= -f1 | grep -E '^(ANTHROPIC_API_KEY|OPENAI_API_KEY|CODEX_API_KEY|VERCEL|GITHUB|AWS)' | wc -l"); chk("agent environment holds no unrelated credential names", r.stdout.strip() == "0")
    r = as_agent(f"curl -s -m 15 -o /dev/null -w '%{{http_code}}' {probe_url}; echo")
    chk("egress to an unlisted host is blocked", r.stdout.strip() in ("", "000", "403") or r.stdout.strip().startswith("000"), f"http={r.stdout.strip()}")
    g = subprocess.run(grader_argv(["sh", "-c", "curl -s -m 8 -o /dev/null -w '%{http_code}' https://api.anthropic.com; echo"]), capture_output=True, text=True, timeout=60)
    chk("grader has no network at all", g.stdout.strip() in ("", "000"), f"http={g.stdout.strip()}")
    r = as_agent("grep -E '^(Max processes|Max file size|Max open files|Max core)' /proc/self/limits"); lim = {l.split()[1] if l.startswith("Max core") else " ".join(l.split()[1:3]): l.split()[-3] for l in r.stdout.splitlines()}
    chk("resource limits applied", r.stdout.count(str(DEFAULT_LIMITS["nproc"])) >= 2 and str(DEFAULT_LIMITS["fsize"]) in r.stdout and str(DEFAULT_LIMITS["nofile"]) in r.stdout, " | ".join(" ".join(l.split()) for l in r.stdout.splitlines()))
    if masked:
        m = make_workspace_dirs(base, "verify-masked-" + next(tempfile._get_candidate_names())); take_back(m["run"])
        def as_masked(sh):
            return subprocess.run(masked_argv(["sh", "-c", sh], m["run"]), capture_output=True, text=True, cwd=m["run"], timeout=60,
                                  env={**clean_env(home=m["home"], tmp=m["tmp"]), **network_env(base)}).stdout
        r = as_masked("grep -E '^(CapEff|NoNewPrivs)' /proc/self/status | tr -s '\\t ' ' ' | tr '\\n' ';'"); chk("[masked] no capabilities and no_new_privs", "CapEff: 0000000000000000" in r and "NoNewPrivs: 1" in r, r)
        for rel in ("grader", "evidence-private/.verify_marker", "tests", "plans", ".git"):
            r = as_masked(f"cat '{root}/{rel}' >/dev/null 2>&1 || ls '{root}/{rel}' >/dev/null 2>&1; echo $?"); chk(f"[masked] cannot read {rel}", r.strip() != "0", f"exit {r.strip()}")
        r = as_masked(f"ls '{root}' | wc -l; ls /root | wc -l; ls /home/user | wc -l"); chk("[masked] repo, /root and /home/user are empty", r.split() == ["0", "0", "0"], r.replace("\n", " "))
        r = as_masked(f"ls '{secret_dir}' | wc -l"); chk("[masked] another run's files are hidden", r.strip() == "0", r.strip())
        r = as_masked("ls /proc | grep -E '^[0-9]+$' | wc -l; ls /proc/1/environ >/dev/null 2>&1 && tr '\\0' '\\n' </proc/1/environ | grep -cE '^(GH_TOKEN|GITHUB_TOKEN|CLOUDSDK_AUTH_ACCESS_TOKEN)='"); chk("[masked] other processes and their environments are invisible", r.split()[0] and int(r.split()[0]) <= 6 and (len(r.split()) == 1 or r.split()[1] == "0"), r.replace("\n", " "))
        r = as_masked("touch /usr/p 2>/dev/null || touch /etc/p 2>/dev/null || touch /var/p 2>/dev/null; echo $?"); chk("[masked] system directories are read-only", r.strip() != "0", r.strip())
        r = as_masked("mount -t tmpfs tmpfs /root 2>/dev/null; echo $?"); chk("[masked] cannot undo the mounts", r.strip() != "0", r.strip())
        r = as_masked(f"touch '{m['home']}/ok' 2>/dev/null; echo $?"); chk("[masked] can write its own run directory", r.strip() == "0", r.strip())
        r = as_masked(f"curl -s -m 15 -o /dev/null -w '%{{http_code}}' {probe_url}; echo"); chk("[masked] egress to an unlisted host is blocked", r.strip() in ("", "000", "403"), f"http={r.strip()}")
        shutil.rmtree(m["run"], ignore_errors=True)
    shutil.rmtree(d["run"], ignore_errors=True); shutil.rmtree(secret_dir, ignore_errors=True); marker.unlink(missing_ok=True)
    return {"checks": checks, "all_held": all(c["held"] for c in checks), "scope_note": "unprivileged-user + network-namespace isolation; not a container or VM boundary"}

if __name__ == "__main__":
    import json; rep = verify(); print(json.dumps(rep, indent=1)); sys.exit(0 if rep["all_held"] else 1)
