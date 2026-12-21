export interface GameEvent {
  event_id: string; sequence: number; period: number; clock_remaining_s: number; elapsed_s: number; event_type: string; event_subtype: string | null;
  team_abbr: string | null; player_id: number | null; player_name: string | null; points: number | null; shot_result: string | null; shot_value: number | null;
  home_score_after: number; away_score_after: number; x: number | null; y: number | null;
}
export interface Scores { impact: number; context: number; novelty: number; evidence: number; total: number }
export interface Snapshot {
  category: string; subject: string; as_of_sequence: number; start_sequence: number; period: number; clock_remaining_s: number; elapsed_s: number; margin_home: number;
  facts: Record<string, number | string | boolean>; evidence_event_ids: string[]; eligible: boolean; scores: Scores | null; why: string;
  copy?: { headline: string; on_air: string; studio_note: string; method: string; version: string };
  verification?: { status: string; failures: string[] };
}
export interface Story { story_id: string; category: string; subject: string; created_sequence: number; start_sequence: number; snapshots: Snapshot[] }
export interface GameFile {
  schema_version: string;
  game: { game_id: number; home_abbr: string; away_abbr: string; game_date: string; public_export_permitted: boolean; synthetic?: boolean };
  versions: { detector: string; ranking: string };
  events: GameEvent[]; stories: Story[]; verification: { checked: number; failed: number };
  quality: Quality;
}
export interface Check { name: string; severity: string; passed: boolean; detail?: string }
export interface Quality {
  checks: { name: string; severity: string; passed: boolean }[];
  recap: { checks: Check[]; n_events: number; events_by_type: Record<string, number>; missing_rate: Record<string, number>; player_attribution: string; fg_located: string };
  source: { dataset: string; commit: string; retrieved: string; sha256: Record<string, string>; license: string; rights: string; season_sweep: string; cross_feed: string; unavailable: string[] };
}
export interface IndexEntry { game_id: number; game_date: string; home: string; away: string; selection_recap_only: string; public_export_permitted: boolean; base?: "games" | "demo"; synthetic?: boolean; home_name?: string; away_name?: string }
