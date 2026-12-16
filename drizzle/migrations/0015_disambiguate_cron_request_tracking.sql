CREATE OR REPLACE FUNCTION public.record_cron_http_request(_jobname text, _url text, _body jsonb DEFAULT '{}'::jsonb, _timeout_milliseconds integer DEFAULT 120000)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $function$
DECLARE
  v_request_id bigint;
  expected_prefix constant text := 'https://sdszjqltoheqhfkeprrd.supabase.co/functions/v1/';
BEGIN
  IF _jobname IS NULL OR length(_jobname) > 100 THEN RAISE EXCEPTION 'Invalid cron job name'; END IF;
  IF _url IS NULL OR left(_url, length(expected_prefix)) <> expected_prefix THEN RAISE EXCEPTION 'Cron URL is not allowed'; END IF;
  IF _timeout_milliseconds < 1000 OR _timeout_milliseconds > 300000 THEN RAISE EXCEPTION 'Invalid cron timeout'; END IF;
  SELECT net.http_post(url := _url, headers := public.get_cron_auth_headers(), body := _body, timeout_milliseconds := _timeout_milliseconds) INTO v_request_id;
  INSERT INTO public.cron_http_requests (request_id, jobname) VALUES (v_request_id, _jobname)
  ON CONFLICT ON CONSTRAINT cron_http_requests_pkey DO UPDATE SET jobname = EXCLUDED.jobname, requested_at = EXCLUDED.requested_at;
  RETURN v_request_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.record_cron_http_request(text,text,jsonb,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_cron_http_request(text,text,jsonb,integer) TO service_role;
DO $test$
DECLARE v_request_id bigint := -9223372036854775807; v_count integer;
BEGIN
  INSERT INTO public.cron_http_requests(request_id,jobname,requested_at) VALUES(v_request_id,'tracker-regression-old',now()-interval '8 days');
  INSERT INTO public.cron_http_requests(request_id,jobname) VALUES(v_request_id,'tracker-regression-new')
  ON CONFLICT ON CONSTRAINT cron_http_requests_pkey DO UPDATE SET jobname=EXCLUDED.jobname,requested_at=EXCLUDED.requested_at;
  SELECT count(*) INTO v_count FROM public.cron_http_requests WHERE request_id=v_request_id AND jobname='tracker-regression-new' AND requested_at>now()-interval '1 minute';
  IF v_count<>1 THEN RAISE EXCEPTION 'Request reuse regression failed'; END IF;
  DELETE FROM public.cron_http_requests WHERE request_id=v_request_id;
  PERFORM public.record_cron_http_request('tracker-verification','https://sdszjqltoheqhfkeprrd.supabase.co/functions/v1/cron-monitor','{"dryRun":true}'::jsonb,120000);
END;
$test$;