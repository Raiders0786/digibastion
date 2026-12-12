import { localClock, weeklyIssueDateFor, type Zone } from './send-window.ts';

const DAY_MS = 86_400_000;

export function isDeliveryOverdue(last: string | null, kind: 'daily' | 'weekly', now: Date): boolean {
  const timestamp = last ? Date.parse(last) : Number.NaN;
  return Number.isFinite(timestamp) && now.getTime() - timestamp >= (kind === 'daily' ? 1.5 : 8) * DAY_MS;
}

/** Recover only the latest completed edition, never a backlog of old emails. */
export function recoveryWeeklyDate(now: Date, zone: Zone, day: number, last: string | null): string | null {
  const scheduled = weeklyIssueDateFor(now, zone, day);
  if (scheduled) return scheduled;
  if (!isDeliveryOverdue(last, 'weekly', now)) return null;
  const clock = localClock(now, zone);
  return new Date(Date.parse(`${clock.date}T00:00:00Z`) - ((clock.weekday + 6) % 7) * DAY_MS).toISOString().slice(0, 10);
}

export function executionIsStale(jobs: { jobname: string; active: boolean; last_run?: string }[], now: Date): boolean {
  const groups = [['fetch-rss-news-hourly'], ['send-newsletters-00', 'send-newsletters-15', 'send-newsletters-30', 'send-newsletters-45']];
  return groups.some((names) => {
    const active = jobs.filter((job) => names.includes(job.jobname) && job.active);
    return active.length === 0 || !active.some((job) => {
      const last = job.last_run ? Date.parse(job.last_run) : Number.NaN;
      return Number.isFinite(last) && now.getTime() - last <= 2 * 3_600_000;
    });
  });
}