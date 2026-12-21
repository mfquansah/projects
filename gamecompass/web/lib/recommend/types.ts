export type SparseVec = [number, number][];
export interface Game {
  id: string; title: string; release: string | null; genres: string[]; tags: string[]; specs: string[];
  url: string | null; developer: string | null; train_users: number;
  esrb?: string[]; pegi?: string[]; platforms?: string[];
}
export interface Meta {
  dataset: string; source_name: string; retrieved?: string; popularity: "historical" | "notability"; has_collaborative: boolean; has_ratings: boolean;
  listing_noun: string; evidence_phrase: string; banner: string; record_label: string;
}
export interface Model {
  model_version: string; meta?: Meta;
  config: { weights: { content: number; cf: number; pop: number }; mmr_lambda: number; cold_slots: number; cold_threshold: number; candidate_pool: number; limit: number };
  vocab: string[]; games: Game[]; vecs: SparseVec[]; pop: number[];
  cf: { nbr: number[][]; sim: number[][]; support: number[][] };
}
export interface RecRequest {
  liked?: string[]; disliked?: string[]; hidden?: string[]; seen?: string[];
  intent_tags?: string[]; required_specs?: string[]; any_specs?: string[];
  /** Opt-in hard filter: with intent_tags, only games carrying at least one of them are eligible. */
  intent_strict?: boolean;
  limit?: number; mmr_lambda?: number; cold_slots?: number; candidate_pool?: number;
  weights?: Partial<{ content: number; cf: number; pop: number }>;
}
export type Reason =
  | { code: "popular_in_training_window"; users: number }
  | { code: "documented_notability"; users: number }
  | { code: "similar_to_liked"; liked: string; shared_tags: string[] }
  | { code: "liked_by_overlapping_players"; via: string; co_count: number }
  | { code: "matches_requested_tags"; tags: string[] }
  | { code: "verified_spec"; spec: string }
  | { code: "new_title_content_match"; train_users: number };
export interface Recommendation {
  game_id: string; title: string; rank: number; score: number;
  components: { content: number | null; cf: number | null; pop: number | null };
  reasons: Reason[]; mode: "personalized" | "popularity_fallback"; model_version: string;
}

export interface Trace {
  mode: "personalized" | "popularity_fallback"; catalog: number; eligible: number; excluded_by_profile: number; excluded_by_filters: number;
  content_candidates: number; cf_candidates: number; popularity_candidates: number; pool: number;
  weights: { content: number; cf: number; pop: number }; mmr_lambda: number; cold_slots: number; model_version: string;
}
