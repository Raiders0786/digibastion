ALTER TABLE public.quiz_scores ADD COLUMN submission_name text;
WITH reserved AS (
 SELECT id, lower(regexp_replace(trim(username),'^@','')) AS name_key,
 row_number() OVER (PARTITION BY lower(regexp_replace(trim(username),'^@','')) ORDER BY created_at,id) AS position
 FROM public.quiz_scores
)
UPDATE public.quiz_scores q SET submission_name=r.name_key FROM reserved r WHERE q.id=r.id AND r.position=1;
ALTER TABLE public.quiz_scores ADD CONSTRAINT quiz_scores_submission_name_key UNIQUE(submission_name);
COMMENT ON COLUMN public.quiz_scores.submission_name IS 'Normalized name reservation for insert-only public quiz submissions; historical duplicate scores remain unchanged.';