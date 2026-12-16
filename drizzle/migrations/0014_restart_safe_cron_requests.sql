-- lovable-cron-fallback-reviewed: schedules stay unchanged; the existing daily maintenance job also expires scheduler tracking history.
-- pg_net request IDs can be reused after a database restart. Tracking must never
-- roll back the HTTP request because an older row already has the same ID.

CREATE OR REPLACE FUNCTION public.record_cron_http_request(
  _jobname text,
  _url text,
  _body jsonb DEFAULT '{}'::jsonb,
  _timeout_milliseconds integer DEFAULT 120000
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
DECLARE
  request_id bigint;
  expected_prefix constant text := 'https://sdszjqltoheqhfkeprrd.supabase.co/functions/v1/';
BEGIN
  IF _jobname IS NULL OR length(_jobname) > 100 THEN
    RAISE EXCEPTION 'Invalid cron job name';
  END IF;
  IF _url IS NULL OR left(_url, length(expected_prefix)) <> expected_prefix THEN
    RAISE EXCEPTION 'Cron URL is not allowed';
  END IF;
  IF _timeout_milliseconds < 1000 OR _timeout_milliseconds > 300000 THEN
    RAISE EXCEPTION 'Invalid cron timeout';
  END IF;

  SELECT net.http_post(
    url := _url,
    headers := public.get_cron_auth_headers(),
    body := _body,
    timeout_milliseconds := _timeout_milliseconds
  ) INTO request_id;

  INSERT INTO public.cron_http_requests (request_id, jobname)
  VALUES (request_id, _jobname)
  ON CONFLICT (request_id) DO UPDATE
  SET
    jobname = EXCLUDED.jobname,
    requested_at = EXCLUDED.requested_at;

  RETURN request_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_cron_http_request(text, text, jsonb, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_cron_http_request(text, text, jsonb, integer) TO service_role;

-- Remove historical IDs that are already colliding with the restarted sequence.
DELETE FROM public.cron_http_requests
WHERE requested_at < now() - interval '7 days';

-- Keep the tracking table bounded so old IDs cannot accumulate again.
SELECT cron.alter_job(
  jobid,
  command := $cron$
  DELETE FROM public.subscriptions
  WHERE is_verified = false
    AND created_at < now() - interval '7 days'
    AND (verification_token_expires_at IS NULL OR verification_token_expires_at < now());

  DELETE FROM public.cron_http_requests
  WHERE requested_at < now() - interval '7 days';
$cron$
)
FROM cron.job
WHERE jobname = 'cleanup-unverified-subscriptions';