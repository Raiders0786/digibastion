-- lovable-cron-fallback-reviewed: no new job; the existing hourly RSS fetch only gets a longer HTTP wait so a large catch-up run is not recorded as a timeout.

-- Delivery health after the 24 October to 12 December 2026 outage.
--
-- 1. get_delivery_health() also returns each overdue subscription's send time
--    (hour, day, time zone) and when the database last started, so
--    cron-monitor can tell "send time still ahead" from "send time missed".
--    Same signature and grants; ids only, never email addresses.
-- 2. fetch-rss-news-hourly waits 180 seconds instead of 120. The first run
--    after the outage saved 1,850 articles in 131 seconds and was logged as a
--    timeout although it succeeded.
--
-- Safe to re-run.

CREATE OR REPLACE FUNCTION public.get_delivery_health()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  WITH overdue AS (
    SELECT id, frequency, last_notified_at, preferred_hour, preferred_day, timezone, timezone_offset
    FROM public.subscriptions
    WHERE is_active
      AND is_verified
      AND (
        (frequency = 'daily' AND coalesce(last_notified_at, created_at) < now() - interval '36 hours')
        OR (frequency = 'weekly' AND coalesce(last_notified_at, created_at) < now() - interval '8 days')
      )
  )
  SELECT jsonb_build_object(
    'rss_last_inserted_at', (
      SELECT max(created_at) FROM public.news_articles WHERE metadata->>'provider' = 'rss'
    ),
    'active_digest_subscriptions', (
      SELECT count(*) FROM public.subscriptions
      WHERE is_active AND is_verified AND frequency IN ('daily', 'weekly')
    ),
    'overdue_count', (SELECT count(*) FROM overdue),
    'overdue', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
          'id', id, 'frequency', frequency, 'last_notified_at', last_notified_at,
          'preferred_hour', preferred_hour, 'preferred_day', preferred_day,
          'timezone', timezone, 'timezone_offset', timezone_offset
        ) ORDER BY last_notified_at NULLS FIRST)
      FROM (SELECT * FROM overdue ORDER BY last_notified_at NULLS FIRST LIMIT 500) shown
    ), '[]'::jsonb),
    'database_started_at', pg_postmaster_start_time(),
    'generated_at', now()
  );
$function$;

SELECT cron.alter_job(
  jobid,
  command := $cron$
  SELECT public.record_cron_http_request(
    'fetch-rss-news-hourly',
    'https://sdszjqltoheqhfkeprrd.supabase.co/functions/v1/fetch-rss-news',
    '{"source":"cron"}'::jsonb,
    180000
  );
$cron$
)
FROM cron.job
WHERE jobname = 'fetch-rss-news-hourly';
