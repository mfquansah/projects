# Task PY-01 — transaction ingestion and validation
Implement both functions in `src/ingest.py` (keep the signatures). Input records are synthetic.

`validate_records(rows) -> (accepted, rejected)`; `rows` is a list of dicts with keys
`txn_id, account_id, amount, currency, timestamp` (values are strings; may be None or missing).
Values are stripped of surrounding whitespace before checking. Checks run in this order; the FIRST failure is the reason:
1. `missing_field` — any of the five fields missing, None or empty.
2. `invalid_amount` — must be a plain positive decimal with at most 2 decimal places (`12`, `12.5`, `12.50`); no signs, commas, exponents, or `.5` / `5.`; must be > 0.
3. `invalid_currency` — must be exactly `USD`, `EUR` or `GBP` (case-sensitive).
4. `invalid_timestamp` — must be a real UTC time formatted `YYYY-MM-DDTHH:MM:SSZ`.
5. `duplicate_txn_id` — an earlier ACCEPTED row had the same (stripped) txn_id.
Accepted rows: dicts with stripped values and `amount` normalised to 2 decimals (`"5"` -> `"5.00"`).
Rejected rows: `{"row": <the original row, unmodified>, "reason": <code>}`. Output order = input order. Do not modify the input.

`run(input_csv, out_dir) -> {"input": n, "accepted": a, "rejected": r}` reads a CSV with a header,
creates `out_dir` if needed and writes `accepted.csv` (header = the five fields) and `rejected.csv`
(the five fields plus `reason`, raw values, empty string for missing). Use `\n` line endings.
Re-running must produce byte-identical files. Check your work with `python -m pytest tests -q`.
