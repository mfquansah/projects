# GameCompass web (Phase 3)

Local-only build. `public/data/` (model + golden cases) is generated from the private UCSD Steam data, which has no stated
redistribution license, so it is gitignored and this app is **not deployable publicly** until a licensed catalog replaces it.

```bash
# from gamecompass/ (needs data/processed from recommender/preprocess.py)
.venv/bin/python recommender/export.py     # writes web/public/data/model.json + golden.json
cd web && npm install && npm test          # 46 tests, including TS vs Python golden parity
npm run build && npx next start -p 3100
```
- `lib/recommend/engine.ts`: TypeScript port of `recommender/engine.py` (same tie-breaks), used in the browser and by `POST /api/recommendations`.
- Profile and event log live in `localStorage` only; "Reset personalization" clears them.
- Fonts: Bricolage Grotesque / Instrument Sans are not bundled yet (system fallback is used).
