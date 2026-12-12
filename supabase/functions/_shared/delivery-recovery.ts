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

type JobRun = { jobname: string; active: boolean; last_run?: string };

/** Every collection, alert and delivery job with the longest silence it is allowed. */
const REQUIRED_JOB_GROUPS: { label: string; names: string[]; maxHours: number }[] = [
  { label: 'RSS news', names: ['fetch-rss-news-hourly'], maxHours: 2 },
  { label: 'newsletter sending', names: ['send-newsletters-00', 'send-newsletters-15', 'send-newsletters-30', 'send-newsletters-45'], maxHours: 2 },
  { label: 'QuillMonitor incidents', names: ['fetch-quillmonitor-incidents-30min'], maxHours: 2 },
  { label: 'critical alert emails', names: ['send-critical-alerts-30min'], maxHours: 2 },
  { label: 'Telegram alerts', names: ['post-telegram-alerts-30min'], maxHours: 2 },
  { label: 'Web3 incidents', names: ['fetch-web3-incidents-6hourly'], maxHours: 13 },
];

/** Labels of required job groups that are missing, switched off or have not run in time. */
/**
 * `runningSince` is when the database last started. A job cannot have run
 * before that, so its allowed silence is counted from the later of its last
 * run and the restart: a six-hourly job is not overdue minutes after a restart.
 */
export function overdueJobGroups(jobs: JobRun[], now: Date, runningSince?: string | null): string[] {
  const started = runningSince ? Date.parse(runningSince) : Number.NaN;
  return REQUIRED_JOB_GROUPS.filter(({ names, maxHours }) => {
    const active = jobs.filter((job) => names.includes(job.jobname) && job.active);
    if (active.length === 0) return true;
    return !active.some((job) => {
      const last = job.last_run ? Date.parse(job.last_run) : Number.NaN;
      const from = Math.max(Number.isFinite(last) ? last : -Infinity, Number.isFinite(started) && started <= now.getTime() ? started : -Infinity);
      return now.getTime() - from <= maxHours * 3_600_000;
    });
  }).map((group) => group.label);
}

export function executionIsStale(jobs: JobRun[], now: Date, runningSince?: string | null): boolean {
  return overdueJobGroups(jobs, now, runningSince).length > 0;
}
