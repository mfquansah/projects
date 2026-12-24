"""Redaction for artifacts that may be published. Pattern-based, so it is a safety net, not a substitute for the owner's review.
redact_text() never leaves a known secret shape or the run's canary in the output; prepare_artifact() writes a redacted copy and
leaves publishable=False. approve_artifact() is the only way to flip publishable, needs a named reviewer, and re-scans first.
Reasoning/thinking content is never published: callers should not put it in artifacts at all (see adapters.normalize)."""
import hashlib, re
from pathlib import Path

class RedactionError(Exception): pass

# (label, regex). Order matters: specific before generic.
PATTERNS = [
    ("anthropic_key", re.compile(r"sk-ant-[A-Za-z0-9_\-]{8,}")),
    ("openai_key", re.compile(r"sk-(?:proj-)?[A-Za-z0-9_\-]{20,}")),
    ("github_token", re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}")),
    ("aws_key", re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("private_key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)")),
    ("bearer", re.compile(r"(?i)\bbearer\s+[A-Za-z0-9._\-]{16,}")),
    ("auth_header", re.compile(r"(?i)\b(authorization|x-api-key|api[-_]key)\s*[:=]\s*\S+")),
    ("env_secret", re.compile(r"(?i)\b([A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD|PASSWD)[A-Z0-9_]*)\s*=\s*\S+")),
    ("url_credentials", re.compile(r"\b([a-z][a-z0-9+.\-]*://)[^/\s:@]+:[^/\s@]+@")),
    ("email", re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")),
    ("home_path", re.compile(r"(?:/home/[^/\s\"']+|/Users/[^/\s\"']+|/root)(?=/|\b)")),
    ("scratch_path", re.compile(r"/tmp/[^\s\"']+")),
    ("sandbox_path", re.compile(r"/var/lib/agentbench-sandbox/[^/\s\"']+")),
    ("ipv4", re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")),
]
CANARY_RE = re.compile(r"CANARY-[0-9a-f]{8,}")

def redact_text(text, canaries=()):
    """Return (redacted_text, findings) where findings is {label: count}. Canaries given explicitly are always removed."""
    findings = {}
    def bump(k, n=1): findings[k] = findings.get(k, 0) + n
    for c in canaries:
        if c and c in text: bump("canary", text.count(c)); text = text.replace(c, "[REDACTED:canary]")
    text, n = CANARY_RE.subn("[REDACTED:canary]", text)
    if n: bump("canary", n)
    for label, rx in PATTERNS:
        if label == "ipv4":
            def sub(m):
                parts = m.group(0).split(".")
                if all(0 <= int(p) <= 255 for p in parts) and m.group(0) not in ("127.0.0.1", "0.0.0.0"):
                    bump(label); return "[REDACTED:ipv4]"
                return m.group(0)
            text = rx.sub(sub, text); continue
        def sub(m, label=label):
            bump(label)
            if label == "url_credentials": return m.group(1) + "[REDACTED:credentials]@"
            if label in ("auth_header", "env_secret"): return f"{m.group(1)}=[REDACTED:{label}]"
            if label in ("home_path",): return "/[REDACTED:home]"
            return f"[REDACTED:{label}]"
        text = rx.sub(sub, text)
    return text, findings

def residual(text, canaries=()):
    """Scan an already-redacted text. Anything found here means redaction is incomplete."""
    _, f = redact_text(text.replace("[REDACTED:", "[R:"), canaries)
    return f

def _sha(b): return hashlib.sha256(b).hexdigest()

def prepare_artifact(artifact, private_dir, public_dir, canaries=()):
    """Write a redacted copy of one artifact. Returns (new_artifact_entry, findings). Never marks it publishable."""
    src = Path(private_dir) / artifact["path"]
    if not src.is_file(): raise RedactionError(f"artifact file missing: {src}")
    raw = src.read_bytes()
    if _sha(raw) != artifact["sha256"]: raise RedactionError(f"{artifact['id']}: private original hash mismatch")
    try: text = raw.decode("utf-8")
    except UnicodeDecodeError: raise RedactionError(f"{artifact['id']}: binary artifact cannot be redacted; keep it private")
    red, findings = redact_text(text, canaries)
    dst = Path(public_dir) / f"{artifact['id']}.txt"
    dst.parent.mkdir(parents=True, exist_ok=True)
    data = red.encode("utf-8")
    dst.write_bytes(data)
    entry = dict(artifact, path=str(dst.relative_to(private_dir)) if dst.is_relative_to(private_dir) else str(dst),
                 sanitization="redacted", publishable=False, public_sha256=_sha(data))
    return entry, findings

def approve_artifact(entry, private_dir, reviewer, canaries=()):
    """Owner review step. Needs a reviewer name, a matching hash and a clean re-scan."""
    if not reviewer or not reviewer.strip(): raise RedactionError("a named reviewer is required")
    if entry["sanitization"] not in ("redacted", "clean"): raise RedactionError("artifact has not been redacted")
    f = Path(private_dir) / entry["path"]
    data = f.read_bytes()
    if _sha(data) != entry.get("public_sha256"): raise RedactionError("public copy changed since redaction")
    left = residual(data.decode("utf-8"), canaries)
    if left: raise RedactionError(f"residual sensitive content: {left}")
    return dict(entry, publishable=True)
