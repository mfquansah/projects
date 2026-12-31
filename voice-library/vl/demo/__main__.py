"""Run the public demo:  python -m vl.demo   (port 7860, the Hugging Face Spaces default).

Environment: DEMO_SEED (folder made by tools/build_seed.py), DEMO_DATA (where visitors' sandboxes live; wiped on start),
ANTHROPIC_API_KEY and DEMO_CLAUDE_USD_PER_DAY (Claude), DEMO_WHISPER_MODEL (default small), plus the limits in
vl/demo/limits.py. Secrets are read from the environment only and never printed.
"""
from __future__ import annotations

import os
from pathlib import Path


def main() -> None:
    import uvicorn

    from vl.demo.gateway import DemoGateway
    from vl.demo.limits import CappedEnricher, CappedQuery, ClaudeBudget, DemoConfig, SharedModels
    from vl.enrich.llm import ClaudeEnricher
    from vl.enrich.query import ClaudeQueryParser, ClaudeReranker
    from vl.index.embeddings import SentenceTransformerEmbedder
    from vl.sounds.tagger import AudioSetTagger
    from vl.transcribe.whisper import FasterWhisperTranscriber
    from vl.usage import UsageMeter

    cfg = DemoConfig.from_env()
    data = Path(os.environ.get("DEMO_DATA", "/tmp/kasa-demo"))
    seed = Path(os.environ.get("DEMO_SEED", "seed"))
    if not (seed / "library.db").is_file():
        raise SystemExit(f"No sample library at {seed}. Build it with tools/build_seed.py (DEMO_SEED points to it).")
    llm_model = os.environ.get("DEMO_LLM_MODEL", "claude-haiku-5-5")
    meter, budget = UsageMeter(), ClaudeBudget(data / "claude-budget.json", cfg)
    parser = reranker = reason = None
    if os.environ.get("ANTHROPIC_API_KEY"):
        enricher = CappedEnricher(ClaudeEnricher(llm_model, meter=meter), budget, meter)
        parser, reranker = CappedQuery(ClaudeQueryParser(llm_model), budget), CappedQuery(ClaudeReranker(llm_model), budget)
    else:
        reason = "Claude isn't connected in this demo, so titles are plain and questions use plain search."
        enricher = _PlainOnly()
    tagger = None
    try:
        tagger = AudioSetTagger()
    except Exception as exc:  # noqa: BLE001 - sounds are a bonus
        print(f"note: sound detection is unavailable ({type(exc).__name__})")
    models = SharedModels(FasterWhisperTranscriber(os.environ.get("DEMO_WHISPER_MODEL", "small")), SentenceTransformerEmbedder(), tagger)
    gw = DemoGateway(cfg, data / "sandboxes", seed, models, enricher, meter=meter, parser=parser, reranker=reranker, claude_reason=reason)
    port = int(os.environ.get("PORT", "7860"))
    print(f"Kasa Adaka demo on port {port} (Claude {'on' if parser else 'off'})")
    uvicorn.run(gw, host="0.0.0.0", port=port, log_level="warning", proxy_headers=False)


class _PlainOnly:
    model_version = "plain"

    def enrich(self, transcript, categories, recorded_at):
        from vl.demo.limits import CappedEnricher
        return CappedEnricher.plain(transcript)


if __name__ == "__main__":
    main()
