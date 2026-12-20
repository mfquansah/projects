"""Normalize one game from the cdn.nba.com-derived feed into the CourtIQ canonical event schema.

Raw source fields stay in the raw frame; this module only derives canonical columns.
Nulls are explicit (None/NaN); nothing is imputed.
"""
from __future__ import annotations
import re
import numpy as np
import pandas as pd

NORMALIZATION_VERSION = "0.1.0"
REG_PERIOD_S, OT_PERIOD_S = 720, 300
_CLOCK = re.compile(r"^PT(\d+)M(\d+(?:\.\d+)?)S$")


def period_length(period: int) -> int:
    return REG_PERIOD_S if period <= 4 else OT_PERIOD_S


def period_start_elapsed(period: int) -> int:
    return REG_PERIOD_S * min(period - 1, 4) + OT_PERIOD_S * max(period - 5, 0)


def parse_clock(clock: str) -> float:
    """'PT09M27.00S' -> 567.0 seconds remaining in the period (clocks count down)."""
    m = _CLOCK.match(str(clock))
    if not m:
        raise ValueError(f"unparseable clock: {clock!r}")
    return int(m.group(1)) * 60 + float(m.group(2))


def elapsed_seconds(period: int, remaining: float) -> float:
    return period_start_elapsed(period) + (period_length(period) - remaining)


def load_game_raw(csv_path: str, game_id: int) -> pd.DataFrame:
    chunks = []
    for ch in pd.read_csv(csv_path, chunksize=200_000, low_memory=False):
        sel = ch[ch.gameId == game_id]
        if len(sel):
            chunks.append(sel)
    if not chunks:
        raise KeyError(f"game {game_id} not found in {csv_path}")
    return pd.concat(chunks, ignore_index=True)


def normalize_game(raw: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Return (events, game_meta). Home/away is inferred from which score column moves on a team's
    made shots, and must be cross-checked by validate.py against an independent source field."""
    df = raw.copy()
    df["scoreHome"] = pd.to_numeric(df.scoreHome, errors="coerce")
    df["scoreAway"] = pd.to_numeric(df.scoreAway, errors="coerce")
    # Stable order: source orderNumber, then actionNumber as explicit tie-break.
    df = df.sort_values(["orderNumber", "actionNumber"], kind="mergesort").reset_index(drop=True)
    gid = int(df.gameId.iloc[0])

    ev = pd.DataFrame(index=df.index)
    ev["game_id"] = gid
    ev["sequence"] = np.arange(len(df))
    ev["event_id"] = [f"{gid}-{int(a):04d}" for a in df.actionNumber]
    ev["source_action_number"] = df.actionNumber.astype(int)
    ev["period"] = df.period.astype(int)
    ev["clock_remaining_s"] = df.clock.map(parse_clock)
    ev["elapsed_s"] = [elapsed_seconds(p, r) for p, r in zip(ev.period, ev.clock_remaining_s)]
    ev["event_type"] = df.actionType
    ev["event_subtype"] = df.subType
    ev["team_id"] = df.teamId.astype("Int64")
    ev["team_abbr"] = df.teamTricode
    ev["player_id"] = df.personId.where(df.personId > 0).astype("Int64")
    ev["player_name"] = df.playerNameI.where(df.personId > 0)
    ev["shot_result"] = df.shotResult.map({"Made": "made", "Missed": "missed"})
    is_fg = df.actionType.isin(["2pt", "3pt"])
    is_ft = df.actionType.eq("freethrow")
    ev["shot_value"] = np.where(df.actionType.eq("3pt"), 3, np.where(df.actionType.eq("2pt"), 2, np.where(is_ft, 1, np.nan)))
    made = ev.shot_result.eq("made")
    ev["points"] = np.where((is_fg | is_ft) & made, ev.shot_value, np.nan)
    ev["home_score_after"] = df.scoreHome
    ev["away_score_after"] = df.scoreAway
    # Coordinates: only the legacy (tenths-of-feet, basket-origin) pair is kept as canonical; units are
    # validated empirically in validate.py. Missing stays null, never (0,0).
    ev["x"] = df.xLegacy.where(is_fg)
    ev["y"] = df.yLegacy.where(is_fg)
    ev["coordinate_system"] = np.where(ev.x.notna() & ev.y.notna(), "nba_legacy_tenths_ft_basket_origin(unverified-docs)", None)
    ev["possession_team_id"] = df.possession.where(df.possession > 0).astype("Int64")
    ev["possession_id"] = pd.array([pd.NA] * len(df), dtype="Int64")  # source has no possession IDs
    ev["source_edited_at"] = df.edited

    # Home/away inference from score movement on made shots.
    d_home = ev.home_score_after.diff().fillna(0)
    d_away = ev.away_score_after.diff().fillna(0)
    votes = {}
    for tid, abbr, dh, da in zip(ev.team_id, ev.team_abbr, d_home, d_away):
        if pd.isna(tid) or (dh == 0 and da == 0):
            continue
        key = (int(tid), abbr)
        votes.setdefault(key, [0, 0])
        votes[key][0] += dh > 0
        votes[key][1] += da > 0
    home = [k for k, v in votes.items() if v[0] > v[1]]
    away = [k for k, v in votes.items() if v[1] > v[0]]
    meta = {
        "game_id": gid,
        "home_team_id": home[0][0] if len(home) == 1 else None,
        "home_abbr": home[0][1] if len(home) == 1 else None,
        "away_team_id": away[0][0] if len(away) == 1 else None,
        "away_abbr": away[0][1] if len(away) == 1 else None,
        "periods": int(ev.period.max()),
        "final_home_score_source": int(ev.home_score_after.iloc[-1]),
        "final_away_score_source": int(ev.away_score_after.iloc[-1]),
        "normalization_version": NORMALIZATION_VERSION,
    }
    return ev, meta
