# Data sources, provenance and rights

Status: **Phase 0 — local evaluation only. Public redistribution is NOT cleared.**

## Source in use
- **shufinskiy/nba_data** — https://github.com/shufinskiy/nba_data (commit `46488f0f8e1cab58fc1256511ea808166a443a15`, retrieved 2026-12-20)
- Files used (2024-25 regular season, `datasets/`): `cdnnba_2024.tar.xz` (primary event feed), `shotdetail_2024.tar.xz` (cross-check), `nbastats_2024.tar.xz` (cross-check).
- SHA-256 of the archives as retrieved:
  - `cdnnba_2024.tar.xz` `35a82e6b29821adb22b8474dea8c51e08847d8e00690d1d5ffde7d000e0087d1`
  - `nbastats_2024.tar.xz` `8f370da00ad0a6d4157921bd161d56ea32647a165d906516f2b36384a6a4989a`
  - `shotdetail_2024.tar.xz` `950100f9c84fe750ae2ac8eaeb82d24cdfb9f60a9ed04ceaa66f64789d7c216e`
- Upstream origin (per the repo README): stats.nba.com / cdn.nba.com endpoints, collected by scripts in that repo.

## Rights assessment
| Question | Finding |
|---|---|
| License of the repository | Apache-2.0 (`LICENSE` in the repo). This covers the author's code/compilation. |
| Does that license the underlying game data? | **No — not established.** The records originate from NBA endpoints; the NBA's own terms govern them. Per the brief, a software license is not assumed to cover underlying data. |
| NBA terms of use reviewed? | **Not yet.** The environment network policy now allows www.nba.com, but the site returns 403 Access Denied to automated clients, so the terms must be read and confirmed by the owner. Not circumvented. |
| Public display / derived metrics permitted? | **Unknown.** |
| Attribution requirements | Unknown for upstream; credit the dataset author regardless. |

**Consequence:** raw files stay in `data/raw/` (gitignored, never deployed). Nothing derived from them is exported to `web/public` until the owner confirms rights or supplies authorized data. Only aggregate validation counts live in `data/manifests/`.

## Known source characteristics (verified on 2024-25 file)
- 686,008 events across 1,230 games (IDs 22400001–22401230); 60 games reach overtime.
- `x`/`y` are 0–100 normalized; `xLegacy`/`yLegacy` are tenths of feet with the basket at the origin. The upstream docs do not state the units; they were **verified empirically** (distance from the origin matches the feed's own `shotDistance` in feet, median error 0.02 ft, p95 0.05 ft).
- `possession` is a team ID, not a possession ID. No possession IDs exist in this file.
- `edited` is a last-edit timestamp, not a correction flag.
- Substitution events list players in/out but starters are not listed, so lineups cannot be reliably reconstructed from this file alone.
