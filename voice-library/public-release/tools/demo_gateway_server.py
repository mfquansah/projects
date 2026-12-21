"""The public demo with fake models (no Whisper, no Claude) for browser tests: python tools/demo_gateway_server.py [port]

Uploaded "audio" is read back as its transcript, like the fakes in tests/. Short delays make the progress states visible.
"""
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import uvicorn  # noqa: E402

from build_seed import build_seed  # noqa: E402
from tests.conftest import FakeEmbedder, FakeEnricher, FakeTranscriber  # noqa: E402
from vl.demo.gateway import DemoGateway  # noqa: E402
from vl.demo.limits import DemoConfig, SharedModels  # noqa: E402


class SlowTranscriber(FakeTranscriber):
    def transcribe(self, audio_path, progress=None):
        time.sleep(0.8)
        return super().transcribe(audio_path, progress)


tmp = Path(tempfile.mkdtemp(prefix="kasa-demo-"))
emb = FakeEmbedder()
build_seed(tmp / "seed", HERE.parent / "demo" / "content", HERE.parent / "demo" / "public" / "audio", emb)
cfg = DemoConfig(max_files=2, max_uploads=3, new_visitors_per_hour=1000, allowed_hosts=["127.0.0.1", "localhost"])
gw = DemoGateway(cfg, tmp / "sandboxes", tmp / "seed", SharedModels(SlowTranscriber(), emb, None), FakeEnricher())
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8799
print(f"demo gateway (fake models) on http://127.0.0.1:{port}", flush=True)
uvicorn.run(gw, host="127.0.0.1", port=port, log_level="warning")
