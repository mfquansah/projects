SELECT strftime('%Y-%W', event_ts) AS cohort_week,
  SUM(event_type='signup') AS signed_up, SUM(event_type='profile_completed') AS completed_profile,
  SUM(event_type='first_action') AS first_action, SUM(event_type='activated') AS activated,
  ROUND(1.0*SUM(event_type='profile_completed')/SUM(event_type='signup'),4) AS profile_rate,
  ROUND(1.0*SUM(event_type='activated')/SUM(event_type='first_action'),4) AS activation_rate
FROM events GROUP BY 1 ORDER BY 1;
