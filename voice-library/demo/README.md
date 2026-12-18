# Kasa Adaka web demo

A public, no-install demo of Kasa Adaka, the local-first searchable library for voice recordings. Visitors search a library of
**11 fictional recordings** by what was said, open a result, and play the exact moment.

It is separate from the original app (everything else in this repository). Nothing here changes how the local-first app works.

## What is real and what is prepared

| | In this demo |
|---|---|
| Recordings | Fictional. Scripts written for the demo, spoken by open-source synthetic voices ([Piper](https://github.com/OHF-Voice/piper1-gpl) voices `en_US-john-medium`, `en_US-joe-medium` and `en_US-kristin-medium`, whose model cards state public domain or CC0, so no attribution or non-commercial terms apply; other Piper voices were rejected because their cards say non-commercial or all rights reserved). No real person's voice is used or cloned. Twi words are spoken by an English voice, so their pronunciation is not authentic. |
| Transcripts | **Prepared from the scripts**, not produced by speech recognition. No transcription accuracy is claimed. |
| Timestamps | Exact by construction: each sentence is synthesized as its own clip and the clips are joined, so every start and end time is known. `tools/validate.py` re-checks them against silences measured in the encoded audio. |
| Titles, summaries, tags | Written for the demo (not generated live). In the full app Claude writes them from the transcript. The page labels them "Generated · written for the demo". |
| Search | Real. Keyword search (BM25) plus meaning search (sentence embeddings), run in the visitor's browser over the transcript segments. No AI service is called and no canned answers exist: the example queries use the same code as any other query. |
| Waveforms | Measured from the actual audio files. |
| Not included | Sample upload, accounts, generated answers, Apple Voice Memos sync. |

## How search works

1. **Precomputed at build time** (`tools/build_data.mjs`): one embedding per transcript segment (96 segments), using `Xenova/all-MiniLM-L6-v2` (quantised ONNX).
2. **In the browser** (`public/js/search.js`, `model.js`): the query is tokenised and scored with BM25 over segments. Once the model has loaded (about 33 MB, served from this site, loaded on the first search) the query is embedded on the visitor's device and compared with every segment.
3. The two rankings are merged by reciprocal rank fusion, with a small bonus for strong meaning matches. Segments are grouped by recording, so each recording appears once with its best excerpts, a "why it matched" line and a timestamp that plays that moment.
4. **It says when there is nothing.** A keyword hit must cover at least half of what was asked (weighted by word rarity) and a meaning hit must reach a similarity cut-off (0.30, chosen on the tuning queries only). Otherwise the page reports no matches and shows nothing invented.
5. Until the model has loaded, or if the browser can't run it, search falls back to keywords only and the page says so.

## Privacy: what is processed where

- Searches are processed in the browser. The model and its runtime are static files on this site; **query text is not sent to any AI service and is not stored.**
- No accounts, uploads, cookies or analytics. The only thing remembered (in local storage) is whether the sample-library notice was dismissed.
- The page is hosted on Vercel, which keeps ordinary request logs like any host.
- A strict Content-Security-Policy (`vercel.json`) allows only this site's own scripts, media and connections.
- No personal recordings are used anywhere. `make_public.py` scans the published copy for personal data.

## Evaluation

`content/eval-queries.json` holds 35 labeled queries: exact, paraphrase, ambiguous (several recordings could be right) and no-evidence (nothing in the library should match). Each is tagged `dev` (used to choose the similarity cut-off and ranking weight) or `test` (held out).

```bash
node tools/eval.mjs --write       # runs the real pipeline, writes public/data/eval-results.json
```

Results for this build (keyword + meaning, 35 queries over 11 recordings and 96 segments):

| Measure | Result |
|---|---|
| Recall@3 | 98% |
| At least one relevant recording in the top 3 | 100% |
| Precision@3 | 70% |
| Mean reciprocal rank | 1.00 |
| The recording most people would mean ranked first | 86% |
| No-evidence queries correctly returned nothing | 75% (6 of 8) |

Keyword-only search (no model) found a relevant recording in the top 3 for 77% of a 28-query earlier version of the set; the meaning half is what handles paraphrases.

**Read these numbers carefully.** The queries were written by the same person who wrote the recordings, in a library of 11 recordings, so this is a regression test and a sanity check, not an independent benchmark. The two held-out no-evidence failures are real: *"notes about my trip to Japan"* returned the book recommendation and *"plans for my wedding anniversary"* returned a family and a travel recording. Loosely related recordings can still pass the similarity cut-off. They were not used to tune it.

The Evaluation page in the demo shows the stored results and can re-run every query live in the visitor's browser, which also measures real search time on that device. Not yet measured: latency on the deployed site across browsers and phones, and a user test of how quickly people find a target recording.

## Run it

```bash
cd demo
npm install
npm run vendor                 # copy the browser runtime into public/vendor
node tools/get_model.mjs       # download the embedding model into public/models (needs huggingface.co)
npm run serve                  # http://127.0.0.1:8799  (serves public/ with byte ranges, so audio can seek)
```

## Rebuild the audio and data

```bash
python3 -m venv .cache/venv && .cache/venv/bin/pip install piper-tts numpy     # plus ffmpeg (or macOS afconvert)
.cache/venv/bin/python tools/make_audio.py       # speaks every segment, joins them, writes audio + content/timings.json
node tools/build_data.mjs                        # library.json, embeddings.bin, related recordings
python3 tools/validate.py                        # audio, timestamps and transcripts must agree
node tools/eval.mjs --write                      # retrieval evaluation
```

## Tests

```bash
npm test                                           # unit tests: stemming, search, metrics, data checks
NODE_PATH=$(npm root -g) node tests/e2e.mjs public # browser test: library, search, playback, seeking, errors, phone layout, CSP
```

## Deploy

Static site. In Vercel, import the repository, set **Root Directory** to `demo`, leave the build settings empty (`vercel.json` sets the output directory to `public`).

## Licences

Code: MIT, like the rest of the repository. Sora font: SIL OFL (`public/fonts`). Embedding model `Xenova/all-MiniLM-L6-v2`: Apache-2.0. Piper voices: public domain or CC0 per their model cards (checked when the audio was made); the Piper engine itself is GPL-3.0 and is only a build-time tool here, not shipped. The demo audio is synthetic and made for this project.

Independent product exploration using fictional sample audio. Not affiliated with or endorsed by Apple.
