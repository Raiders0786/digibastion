# Project Architecture Rules

- Legacy digest delivery stays disabled after newsletter cutover, except for a signed-in administrator's own live-data test; previews must not change subscriber schedules.

- Newsletter dispatch recovers only missing current editions and overdue current-period sends through the existing idempotent ledger; this heals missed builds without replaying an email backlog or rewriting sent editions.
- Daily editions record successful RSS coverage across their closed period; empty editions without confirmed coverage must not claim the day was quiet.
- A failed scheduled run is critical only when the same job fails `CRITICAL_FAILURE_STREAK` runs in a row or the success rate drops below `CRITICAL_SUCCESS_RATE`; a one-off gateway error that the next run recovers from is a warning and sends no email.
- No scheduled job calls `send-digest-emails`; after cutover it sends nothing and each call is only another request that can fail.
- Cron monitor dry runs never send notifications; health messages name delivery failures separately from unavailable health data.
- Cron health requires recent execution of every collection, alert and delivery job listed in `REQUIRED_JOB_GROUPS` plus delivery freshness, not just successful observed requests; a stopped scheduler or a single dropped job must never appear healthy.
- An RSS run is recorded as successful when at least one publisher was collected and every article write succeeded, with failed publishers named in `error_summary`; daily coverage and admin health read that flag, so one flaky publisher must not mark the hour as uncollected.
- RSS publisher requests have bounded timeouts and concurrency and inserts ignore UID conflicts in batches; one stalled publisher cannot prevent other sources from being saved.

- External threat-intelligence providers use isolated protected ingestion functions that normalize into `news_articles`; this preserves source independence and keeps credentials server-only.
- Provider-specific incident fields live in `news_articles.metadata`; this keeps the public feed schema stable while supporting rich source-aware UI and emails.
- Ingestion functions record sanitized aggregate outcomes in `threat_intel_ingestion_runs`; this provides private operational health without storing provider payloads or credentials.
- Cross-name incident matches require an identical dated social-post reference, exact incident date and equal positive plausible loss; this catches differently titled reports without broad fuzzy merges.
- Generated types include `get_weekly_newsletter`; `list_weekly_newsletters` is cast locally in `WeeklyArchive.tsx` until Lovable regenerates `types.ts` after `20261014100000`, and both local casts should go once it has; this keeps the app compiling without hand edits to generated types.
- New migrations sort after the newest file and keep one signature per RPC name, dropping the old one in the same file; Lovable applies migrations in filename order and an extra overload makes PostgREST calls ambiguous.
- Modules in `supabase/functions/_shared/` that the app or tests import have no `https://` or `npm:` imports, no `Deno` references and no `replaceAll`; Vitest, Vite and the ES2020 target must be able to load them.
- Never hand-edit `src/integrations/supabase/types.ts`, `.lovable/`, `drizzle/` or the root `roadmap.md`; Lovable owns them and overwrites them (the public roadmap is `docs/ROADMAP.md`).
- Never say an incident is verified by Digibastion, name the source on every incident, and keep "Powered by QuillMonitor" on QuillMonitor-only records; Digibastion relays what sources report and does not verify incidents itself, so readers must always see whose claim they are reading.
- No personal email addresses in migrations, seeds, functions or docs, only role addresses on `@digibastion.com`; the repo is public.
- Run `npm run seo:generate` after changing a route, guide or checklist; the sitemap, `llms.txt` and `llms-full.txt` are generated from the same data and a test fails when they drift.
- `.github/workflows/threat-intel-heartbeat.yml` checks the backend and article freshness from outside and opens a GitHub issue; in-database monitoring goes silent when the database itself is stopped, so never rely on it alone.
- Delivery and job alarms count silence from the later of the last run and the database start, and a subscriber is late only after their own send time has passed by two hours; a restart or a send time still ahead must not raise a critical alert, while RSS staleness is never forgiven.
- Public pages that show live incidents also reload on a timer through `useAutoRefresh`; the live connection alone can drop silently.
- Every email and post that picks records by collection time also applies a source-date floor (`MAX_REPORT_AGE_MS` for real-time alerts, `digestPublishedFloor` for daily and weekly editions); a catch-up import after an outage must not present old incidents as new.
- Firecrawl calls use the `/v2` API and failed provider calls record the HTTP status; `/v1` was removed and failed silently as "0 incidents".
- Cron request tracking upserts reused `pg_net` IDs and daily maintenance deletes tracking rows after 7 days; a restarted request sequence must never roll back a scheduled HTTP request.
- Cron tracker locals use a distinct prefix and conflicts name the primary-key constraint; PL/pgSQL must never confuse a local request number with a column.
- Public quiz submissions insert scores with conflict-ignore only, never update a claimed username; an unauthenticated name cannot prove ownership.
- Quiz public names use a unique normalized submission reservation; preserve historical duplicate score rows while preventing new concurrent name claims.
