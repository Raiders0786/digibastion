# Fix alerts, heartbeat, subscriber delivery and feed refresh

## What I checked just now

- Every scheduled job has run on time since the backend came back at 10:03 UTC.
- 12 of 14 digest subscribers have been sent their email today. The other 2 chose 9 am in US time zones, so their emails are due at 14:00 and 16:00 UTC.
- The "CRITICAL" alert email is caused by those same 2 subscribers. The alarm counts them as late even though their delivery time has not arrived yet.
- The 10:15 news collection worked (1,850 articles saved) but took 131 seconds, longer than the 120 seconds the scheduler waits, so it was logged as a failure. That is the "1 failed run, 1 timeout" in the alert.
- On the threat intel page, the "Web3 Incidents", "RSS Feeds" and "AI Summarize" buttons are shown to admins only. Visitors get new items through a live connection; the Alerts tab also refreshes on a timer, but the main feed has no timer to fall back on if the live connection drops.
- One Project monitoring finding is open: "Replace deprecated AI models". The article summaries and the weekly report name older AI models.
- The GitHub heartbeat file is saved, but I cannot see GitHub from here, so I do not know whether it has run.

## Steps

1. Stop the false "CRITICAL" emails
   - A daily or weekly subscriber counts as late only when their own delivery time has passed and nothing was sent, not while that time is still ahead.
   - Add tests for both cases, using the two subscribers above as the example.

2. Stop slow catch-up runs being logged as failures
   - Give the news collection job a 180 second wait instead of 120 (one small database change to that job only).
   - Confirm the 11:15 UTC run is recorded as a success.

3. Make the threat intel feed refresh itself
   - Reload the feed and the home page "Latest alerts" every 5 minutes, and whenever someone returns to the tab, so the page stays current even when the live connection is down.
   - Check all three admin buttons end to end, and show a clear message when one fails instead of a generic error.
   - Check the pull-to-refresh and "Clear filters" buttons in the browser on phone and desktop sizes.

4. Subscriber delivery
   - Leave the 2 remaining subscribers on their chosen 9 am; confirm both sends after 14:00 and 16:00 UTC, with no duplicates.
   - Confirm the next daily build at 00:05 UTC produces an edition that covers the full day.

5. Heartbeat
   - Switch the check to the current public key and have it also confirm the live site answers.
   - You run "Threat intel heartbeat" once from the GitHub Actions tab; I cannot trigger it. A green run means it works.

6. Project monitoring finding
   - Check each AI model named in the code against the current list, replace only the outdated ones, and test a summary before marking the finding fixed.

7. Final check
   - Run the full test suite, read the health report after the 11:07 and 12:07 UTC runs, and report exactly what passed and what is still waiting on a scheduled time.

## Not included unless you say so

- Sending the 2 remaining subscribers their email immediately instead of at their chosen hour.
- Rewording the threat feed, methodology and weekly report pages.

## Technical details

- Step 1: `get_delivery_health()` and `_shared/delivery-health.ts` / `delivery-recovery.ts`; overdue requires the subscriber's latest local send window (preferred_hour, timezone or timezone_offset, preferred_day) to be at least 2 hours in the past. New migration replacing the function with the same signature; redeploy `cron-monitor`.
- Step 2: `cron.alter_job` for `fetch-rss-news-hourly` with `_timeout_milliseconds` 180000, migration marked `-- lovable-cron-fallback-reviewed`.
- Step 3: interval plus `visibilitychange` refetch in `useNewsArticles` and `Index.tsx`; no change to who may call the ingestion functions (cron secret or admin only).
- Step 5: `.github/workflows/threat-intel-heartbeat.yml`.
- Step 6: `summarize-article/index.ts` and `_shared/weekly-ai.ts`; `WEEKLY_AI_ENABLED` stays as it is.
