# Phase 1 report: intelligence engine (local only)

Run 2026-12-20. Outputs are written to `data/derived/` (gitignored). Public export is OFF because source rights are unresolved.

## Results
| Check | Result |
|---|---|
| Unit/known-answer/no-lookahead tests | 18 pass (`PYTHONPATH=. python3 -m pytest -q tests`); the real-game test skips when raw data is absent |
| Game 22400889 (PHX 119-117 LAC) | 11 stories, 69 snapshots, all verified |
| Game 22400826 (OKC 128-131 MIN, OT) | 8 stories, 60 snapshots, 59 eligible, all eligible verified |
| Robustness sample: 60 random games (seed 7) | 2,411 snapshots verified, 0 failures, 0 blocked; median 11 stories/game (range 3-21) |

Computed facts cross-check against Phase 0 signals: PHX's 23-point deficit and MIN's 25-point deficit match the independent whole-game scan.

## Not done / caveats
- The brief's **independent human review of 15-20 stories has NOT been done**. The automated verifier is self-consistency only.
- Thresholds and weights were set a priori; one correction was made after reading game 22400889 (lead changes need a prior lead of >= 4, because early 4-2 flips outranked meaningful stories). The 60-game sample was run after that change and was not used for tuning.
- No scoring corrections occur in the checked data, so correction handling is untested on real data.
- Shooting shift and lineup stories are not implemented.
- Replay UI is Phase 2; rights for public display are unresolved.
