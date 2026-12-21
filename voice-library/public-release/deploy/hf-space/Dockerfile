# Kasa Adaka public demo for a Hugging Face Space (Docker). The Space repo holds only this file and README.md:
# the app itself is cloned from the public GitHub repository at build time, so "Factory reboot" picks up updates.
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user PATH=/home/user/.local/bin:$PATH PYTHONUNBUFFERED=1 \
    HF_HOME=/home/user/.cache/huggingface TOKENIZERS_PARALLELISM=false
WORKDIR /home/user/app

ARG REPO=https://github.com/mfquansah/kasa-adaka
ARG REF=main
RUN git clone --depth 1 --branch "$REF" "$REPO" .

RUN pip install --no-cache-dir torch torchaudio --index-url https://download.pytorch.org/whl/cpu \
    && pip install --no-cache-dir -r deploy/hf-space/requirements-demo.txt

# Download the models now, so the first visitor's upload isn't slow.
RUN python -c "from faster_whisper import WhisperModel; WhisperModel('small', compute_type='int8')" \
    && python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')" \
    && python -c "from vl.sounds.tagger import AudioSetTagger; AudioSetTagger()"

# The fictional sample library (with real embeddings and sound detection, like any imported recording).
RUN python tools/build_seed.py --out /home/user/seed

ENV DEMO_REPO_URL=https://github.com/mfquansah/kasa-adaka DEMO_SEED=/home/user/seed DEMO_DATA=/tmp/kasa-demo PORT=7860
EXPOSE 7860
# Secrets (set in the Space's settings, never in this file): ANTHROPIC_API_KEY, DEMO_CLAUDE_USD_PER_DAY
CMD ["python", "-m", "vl.demo"]
