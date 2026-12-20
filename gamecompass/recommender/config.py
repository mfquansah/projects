"""Pre-declared protocol constants (frozen before any evaluation)."""
PREPROCESS_VERSION = "pp-1"
MIN_HOURS = 2.0                      # positive = reviewed AND hours >= MIN_HOURS (engagement, NOT a like)
TRAIN_END = "2017-06-30"             # inclusive
VAL_END = "2017-09-30"               # inclusive; test = (VAL_END, end of data]
SEED = 13
SALT = b"gamecompass-preflight-v1"
CF_MIN_COOC = 5
CF_SHRINK = 10.0
CF_TOPK = 50
HYBRID_WEIGHTS = {"content": 0.45, "cf": 0.35, "pop": 0.15, "ctx": 0.05}  # initial hypotheses; tune on val only
MMR_LAMBDA = 0.8
