import shutil
from .base import HarnessAdapter, AdapterUnavailable

class CodexAdapter(HarnessAdapter):
    """Placeholder. Codex flags must be verified against an installed CLI (`codex exec --help`) before any
    command line is written; guessing them would be fabrication. Until then this adapter refuses to run."""
    harness = "codex"
    def preflight(self):
        path = shutil.which("codex")
        if not path: return {"installed": False, "blocker": "`codex` CLI not found on PATH; install it and configure auth, then implement/verify this adapter"}
        return {"installed": True, "path": path, "blocker": "adapter not implemented: verify `codex exec` flags, sandbox/approval options and event shape first"}
    def execute(self, config, task, run_dir):
        raise AdapterUnavailable(self.preflight()["blocker"])
    def cancel(self): pass
    def normalize(self, events): raise AdapterUnavailable("codex adapter not implemented")
