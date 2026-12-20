WITH ev AS (
  SELECT user_id, event_type, event_ts FROM events
  WHERE user_id IS NOT NULL AND user_id <> '' AND event_ts IS NOT NULL AND event_ts <> ''
), su AS (
  SELECT user_id, MIN(event_ts) AS signup_ts FROM ev WHERE event_type = 'signup' GROUP BY user_id
), per_user AS (
  SELECT su.user_id, date(su.signup_ts, 'weekday 1', '-7 days') AS cohort_week,
    MAX(ev.event_type = 'profile_completed') AS p,
    MAX(ev.event_type = 'first_action') AS a,
    MAX(ev.event_type = 'activated') AS v
  FROM su JOIN ev ON ev.user_id = su.user_id AND ev.event_ts >= su.signup_ts
  GROUP BY su.user_id
)
SELECT cohort_week, COUNT(*) AS signed_up, SUM(p) AS completed_profile, SUM(a) AS first_action,
  SUM(v) AS activated, ROUND(1.0 * SUM(p) / COUNT(*), 4) AS profile_rate,
  ROUND(1.0 * SUM(v) / MAX(SUM(a),1), 4) AS activation_rate
FROM per_user GROUP BY cohort_week ORDER BY cohort_week;
