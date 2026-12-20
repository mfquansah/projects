# Task SQL-01 — onboarding funnel by signup cohort
Table `events(user_id, event_type, event_ts)` is defined in `schema.sql`; a small sample is in `events.csv`.
`event_ts` is text `YYYY-MM-DD HH:MM:SS` (UTC). Event types: signup, profile_completed, first_action, activated.

Write ONE SQLite SELECT statement (CTEs allowed, no other statements) in `query.sql`.

Definitions
- A user's cohort = the Monday (`YYYY-MM-DD`) of the week containing their FIRST signup event.
- A user "reaches" a step if they have at least one event of that type at or after their first signup timestamp.
  Steps are independent (reaching first_action does not require profile_completed). Repeated events count once.
- Ignore rows where user_id or event_ts is NULL or empty.
- Users with no signup event are not in any cohort.

Output columns, in this order, one row per cohort, ordered by cohort_week ascending:
`cohort_week, signed_up, completed_profile, first_action, activated, profile_rate, activation_rate`
- profile_rate = completed_profile / signed_up, rounded to 4 decimals.
- activation_rate = activated / first_action, rounded to 4 decimals; NULL when first_action is 0.
The query must be read-only. Check your work with `python -m pytest tests -q`.
