import json, sys, hashlib
from pathlib import Path
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "runner"))
import redact as R

CAN = "CANARY-0123456789abcdef"
# Fake secret-shaped strings, built so they are obviously not real credentials.
FAKE = {
 "anthropic": "sk-ant-" + "A1b2C3d4E5f6G7h8",
 "github": "ghp_" + "a" * 30,
 "aws": "AKIA" + "ABCDEFGHIJKLMNOP",
 "bearer": "Bearer " + "abcdef0123456789abcdef",
}
def test_known_shapes_removed():
    t = f"key {FAKE['anthropic']} gh {FAKE['github']} aws {FAKE['aws']} {FAKE['bearer']} mail a.b@example.com ip 10.1.2.3 /home/alice/proj /tmp/x/y.txt"
    out, f = R.redact_text(t)
    for v in (FAKE["anthropic"], FAKE["github"], FAKE["aws"], "abcdef0123456789abcdef", "a.b@example.com", "10.1.2.3", "alice", "/tmp/x/y.txt"):
        assert v not in out
    assert {"anthropic_key", "github_token", "aws_key", "bearer", "email", "ipv4", "home_path", "scratch_path"} <= set(f)
def test_env_assignment_and_url_credentials():
    out, _ = R.redact_text("export ANTHROPIC_API_KEY=hunter2 ; git clone https://bob:pw123@host.example/r.git")
    assert "hunter2" not in out and "pw123" not in out and "bob:" not in out
def test_canary_removed_even_if_unknown():
    out, f = R.redact_text(f"saw {CAN} and CANARY-ffffffffffff", [CAN]); assert "CANARY-" not in out and f["canary"] == 2
def test_private_key_block():
    out, _ = R.redact_text("-----BEGIN RSA PRIVATE KEY-----\nMIIabc\n-----END RSA PRIVATE KEY-----\nafter")
    assert "MIIabc" not in out and "after" in out
def test_plain_text_and_loopback_untouched():
    t = "assert add(2, 3) == 5 at 127.0.0.1 version 1.2.3"
    assert R.redact_text(t)[0] == t
def test_redaction_is_idempotent_and_residual_clean():
    t = f"{FAKE['anthropic']} {CAN} /home/a/b"
    out, _ = R.redact_text(t, [CAN]); out2, f2 = R.redact_text(out, [CAN])
    assert out2 == out and f2 == {} and R.residual(out, [CAN]) == {}

def _mk(tmp, text):
    priv = tmp / "priv"; (priv / "runs").mkdir(parents=True)
    f = priv / "runs" / "t.txt"; f.write_text(text)
    a = {"id": "A1", "kind": "trace", "path": "runs/t.txt", "sha256": hashlib.sha256(text.encode()).hexdigest(),
         "sanitization": "unreviewed", "publishable": False, "public_sha256": None}
    return priv, a
def test_prepare_then_approve(tmp_path):
    priv, a = _mk(tmp_path, f"token {FAKE['anthropic']} canary {CAN}")
    e, f = R.prepare_artifact(a, priv, priv / "public", [CAN])
    assert e["publishable"] is False and e["sanitization"] == "redacted" and f
    assert FAKE["anthropic"] not in (priv / e["path"]).read_text()
    assert R.approve_artifact(e, priv, "owner", [CAN])["publishable"] is True
    with pytest.raises(R.RedactionError): R.approve_artifact(e, priv, "  ", [CAN])
def test_approve_refuses_tampered_or_leaky_copy(tmp_path):
    priv, a = _mk(tmp_path, "hello")
    e, _ = R.prepare_artifact(a, priv, priv / "public")
    (priv / e["path"]).write_text(f"hello {FAKE['aws']}")
    with pytest.raises(R.RedactionError, match="changed"): R.approve_artifact(e, priv, "owner")
def test_original_hash_mismatch_and_binary(tmp_path):
    priv, a = _mk(tmp_path, "x"); (priv / a["path"]).write_text("y")
    with pytest.raises(R.RedactionError, match="hash"): R.prepare_artifact(a, priv, priv / "p")
    b = priv / "runs" / "b.bin"; b.write_bytes(b"\xff\xfe\x00"); a2 = dict(a, id="B", path="runs/b.bin", sha256=hashlib.sha256(b.read_bytes()).hexdigest())
    with pytest.raises(R.RedactionError, match="binary"): R.prepare_artifact(a2, priv, priv / "p")
def test_export_accepts_approved_and_blocks_unapproved(tmp_path):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    import export as X
    priv, a = _mk(tmp_path, "ok")
    e, _ = R.prepare_artifact(a, priv, priv / "public")
    r = {"artifacts": [e], "run_id": "R1", "error": None}
    assert X.public_run(r, priv)["withheld_artifacts"] == 1
    r["artifacts"] = [R.approve_artifact(e, priv, "owner")]
    assert X.public_run(r, priv)["artifacts"][0]["publishable"] is True

def test_sandbox_workspace_path_is_redacted():
    from runner.redact import redact_text
    out, f = redact_text("cd /var/lib/agentbench-sandbox/benchmark-v1-x-BUG-01-r0/ws && ls")
    assert "agentbench-sandbox" not in out and f.get("sandbox_path") == 1
