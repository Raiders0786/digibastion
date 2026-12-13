-- Cron health: retire the duplicate legacy digest jobs and count streaks.
--
-- 1. send-digests-hourly-00/15/30/45 still called send-digest-emails four
--    times an hour, although that function answers "newsletters_live" and
--    sends nothing since the newsletter cutover. Each call was one more
--    request that could fail and raise an alert. send-newsletters-00/15/30/45
--    do the sending; an administrator's own test call needs no job.
-- 2. get_cron_monitor_data() also returns, per job, how many runs have failed
--    since that job last succeeded (consecutive_failures), so cron-monitor
--    can tell a one-off gateway error that recovered on the next run from a
--    job that keeps failing. Same signature and grants.
--
-- No new job. Safe to re-run.

SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname IN (
  'send-digests-hourly-00',
  'send-digests-hourly-15',
  'send-digests-hourly-30',
  'send-digests-hourly-45'
);

CREATE OR REPLACE FUNCTION public.get_cron_monitor_data(hours_back integer DEFAULT 24)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'cron', 'net'
AS $function$
DECLARE
  cutoff timestamptz;
  result jsonb;
BEGIN
  IF hours_back < 1 OR hours_back > 168 THEN
    RAISE EXCEPTION 'hours_back must be between 1 and 168';
  END IF;
  cutoff := now() - make_interval(hours => hours_back);

  WITH http_runs AS (
    SELECT
      tracked.jobname,
      tracked.requested_at,
      response.status_code,
      response.error_msg,
      CASE
        WHEN response.error_msg IS NOT NULL THEN 'failed'
        WHEN response.status_code BETWEEN 200 AND 299 THEN 'succeeded'
        WHEN response.status_code IS NULL THEN 'pending'
        ELSE 'failed'
      END AS outcome
    FROM public.cron_http_requests tracked
    LEFT JOIN net._http_response response ON response.id = tracked.request_id
    WHERE tracked.requested_at >= cutoff
  ),
  direct_runs AS (
    SELECT
      job.jobname,
      details.start_time AS requested_at,
      NULL::integer AS status_code,
      CASE WHEN details.status = 'failed' THEN details.return_message ELSE NULL END AS error_msg,
      CASE WHEN details.status = 'succeeded' THEN 'succeeded' ELSE 'failed' END AS outcome
    FROM cron.job job
    JOIN cron.job_run_details details ON details.jobid = job.jobid
    WHERE details.start_time >= cutoff
      AND job.command NOT LIKE '%record_cron_http_request%'
  ),
  all_runs AS (
    SELECT jobname, requested_at, status_code, error_msg, outcome FROM http_runs
    UNION ALL
    SELECT jobname, requested_at, status_code, error_msg, outcome FROM direct_runs
  ),
  job_rows AS (
    SELECT jsonb_build_object(
      'jobname', job.jobname,
      'schedule', job.schedule,
      'active', job.active,
      'last_run', latest.requested_at,
      'last_status', latest.outcome,
      'last_error', latest.error_msg,
      'recent_successes', count(*) FILTER (WHERE runs.outcome = 'succeeded'),
      'recent_failures', count(*) FILTER (WHERE runs.outcome = 'failed'),
      'consecutive_failures', count(*) FILTER (
        WHERE runs.outcome = 'failed'
          AND (last_ok.requested_at IS NULL OR runs.requested_at > last_ok.requested_at)
      )
    ) AS value
    FROM cron.job job
    LEFT JOIN all_runs runs ON runs.jobname = job.jobname
    LEFT JOIN LATERAL (
      SELECT requested_at, outcome, error_msg
      FROM all_runs latest_run
      WHERE latest_run.jobname = job.jobname
      ORDER BY requested_at DESC
      LIMIT 1
    ) latest ON true
    LEFT JOIN LATERAL (
      SELECT max(ok_run.requested_at) AS requested_at
      FROM all_runs ok_run
      WHERE ok_run.jobname = job.jobname AND ok_run.outcome = 'succeeded'
    ) last_ok ON true
    GROUP BY job.jobname, job.schedule, job.active,
      latest.requested_at, latest.outcome, latest.error_msg
    ORDER BY job.jobname
  ),
  error_rows AS (
    SELECT jsonb_build_object(
      'id', row_number() OVER (ORDER BY requested_at DESC),
      'created', requested_at,
      'error', coalesce(error_msg, 'HTTP ' || status_code::text),
      'status_code', status_code
    ) AS value
    FROM all_runs
    WHERE outcome = 'failed'
    ORDER BY requested_at DESC
    LIMIT 10
  ),
  totals AS (
    SELECT
      count(*) FILTER (WHERE outcome <> 'pending') AS total_runs,
      count(*) FILTER (WHERE outcome = 'failed') AS failed_runs,
      count(*) FILTER (WHERE error_msg ILIKE '%timeout%') AS timeout_errors,
      count(*) FILTER (WHERE status_code >= 400) AS http_errors
    FROM all_runs
  )
  SELECT jsonb_build_object(
    'jobs', coalesce((SELECT jsonb_agg(value) FROM job_rows), '[]'::jsonb),
    'recent_errors', coalesce((SELECT jsonb_agg(value) FROM error_rows), '[]'::jsonb),
    'total_runs', totals.total_runs,
    'failed_runs', totals.failed_runs,
    'timeout_errors', totals.timeout_errors,
    'http_errors', totals.http_errors
  ) INTO result
  FROM totals;

  RETURN result;
END;
$function$;
