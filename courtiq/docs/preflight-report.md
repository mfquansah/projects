# Phase 0 preflight report

Run date 2026-12-20, normalization v0.1.0. Reproduce:
```bash
PYTHONPATH=. python3 -m pipeline.preflight --raw-dir data/raw/shufinskiy_2024 --game-id 22400889
PYTHONPATH=. python3 -m pytest -q tests
```
Machine-readable results: `data/manifests/preflight_<game_id>.json`.

## Games checked
Selected from computed signals over all 1,230 games, not from a pre-set narrative.

| Game ID | Date | Matchup | Final (source) | Why selected |
|---|---|---|---|---|
| 22400889 | 2025-03-04 | LAC @ PHX | PHX 119, LAC 117 | Regulation, 2-pt margin; winner overcame a 23-pt deficit |
| 22400826 | 2025-02-24 | MIN @ OKC | OKC 128, MIN 131 (OT) | Winner overcame 25-pt deficit; 9 lead changes; exercises overtime handling |

## Results (both games)
- Hard checks: **all pass** (unique IDs, contiguous sequence, monotonic clock incl. overtime, score delta equals points on every event, recomputed score equals source score, single scoring side, game-end marker).
- Cross-checks against the stats.nba.com feed and shotdetail file: final score matches, home/away matches, FGA/FGM counts match, and shot coordinates agree on 100% of joined shots (163/163 and 203/203).
- Counts: 22400889 has 507 events (4 periods); 22400826 has 673 events (5 periods).
- Capabilities: scoring state, player attribution (≈93%), shot coordinates (every FG) are supported. Possession IDs are not in the source. Lineups are not reliably derivable.

## Dataset-wide sweep (all 1,230 games)
Same hard checks: **1,227 pass, 3 fail** and would be blocked from publication as verified games:
- 22400322: an event follows the game-end marker.
- 22400326: clock rises within period 3 (events 0585).
- 22400334: clock rises within overtime (event 0758). This game has 32 lead changes, so it is excluded despite being interesting.

## Check integrity
Negative tests confirm each check can fail: a corrupted score, a backwards clock, and a (0,0) coordinate on a far shot are each caught by the intended check. A first version of the (0,0) check was a false positive, since (0,0) is the rim, and was rewritten to compare against the feed's `shotDistance`.

## Limitations of this verification
- "Independent" final-score verification is against other feeds from the **same provider family**, not an official game summary.
- Rights for public display are unresolved (see `data-sources.md`).
