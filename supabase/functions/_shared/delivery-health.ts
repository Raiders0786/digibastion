// Decides which delivery problems cron-monitor emails the admins about.
// Pure module: no Deno or URL imports, so vitest can import it.
//
// - rss-stale: no RSS article inserted for 8 hours on a weekday (UTC), or 30
//   hours on a weekend, when the feeds publish less. The RSS job can succeed
//   every hour and still insert nothing, so job health alone misses this.
// - digest-overdue: an active daily subscriber has had no digest for 36
//   hours (8 days for weekly) AND their own send time has passed, by two
//   hours or more, while the database was running. Someone whose send time
//   is still ahead, or fell inside an outage, is waiting, not late:
//   send-newsletters catches them up at their next send time.
// Each problem is emailed at most once every 12 hours.

import { localClock, resolveZone, weeklyDayOf, zonedInstant } from './send-window.ts';

export type DeliveryAlertKind = 'rss-stale' | 'digest-overdue';

export interface DeliveryHealth {
  rss_last_inserted_at: string | null;
  active_digest_subscriptions: number;
  overdue_count: number;
  overdue: OverdueRow[];
  /** When the database last started; send times before it could not have been served. */
  database_started_at?: string | null;
}

export interface OverdueRow {
  id: string;
  frequency: string;
  last_notified_at: string | null;
  preferred_hour?: number | null;
  preferred_day?: number | null;
  timezone?: string | null;
  timezone_offset?: number | string | null;
}

export interface DeliveryAlert {
  kind: DeliveryAlertKind;
  summary: string;
  lines: string[];
}

const HOUR_MS = 3_600_000;
export const RSS_STALE_WEEKDAY_HOURS = 8;
export const RSS_STALE_WEEKEND_HOURS = 30;
export const DELIVERY_ALERT_REPEAT_HOURS = 12;
export const SEND_WINDOW_GRACE_HOURS = 2;
const DEFAULT_SEND_HOUR = 9;
const DAY_MS = 86_400_000;

/** The most recent moment the subscriber's own send time came round, at or before now. */
export function lastSendWindow(row: OverdueRow, now: Date): Date | null {
  const offset = row.timezone_offset === null || row.timezone_offset === undefined ? null : Number(row.timezone_offset);
  const zone = resolveZone(row.timezone, offset);
  const hour = Number.isInteger(row.preferred_hour) && Number(row.preferred_hour) >= 0 && Number(row.preferred_hour) <= 23
    ? Number(row.preferred_hour) : DEFAULT_SEND_HOUR;
  const weeklyDay = weeklyDayOf(row.preferred_day);
  const today = Date.parse(`${localClock(now, zone).date}T00:00:00.000Z`);
  for (let back = 0; back <= 8; back += 1) {
    const day = new Date(today - back * DAY_MS);
    if (row.frequency === 'weekly' && day.getUTCDay() !== weeklyDay) continue;
    const window = zonedInstant(day.toISOString().slice(0, 10), hour, zone);
    if (window.getTime() <= now.getTime()) return window;
  }
  return null;
}

/** Overdue rows whose send time passed, unserved, while the database was running. */
export function lateSubscribers(health: DeliveryHealth, now: Date): OverdueRow[] {
  const startedAt = health.database_started_at ? Date.parse(health.database_started_at) : Number.NaN;
  return health.overdue.filter((row) => {
    const window = lastSendWindow(row, now);
    if (!window) return true;
    if (now.getTime() - window.getTime() < SEND_WINDOW_GRACE_HOURS * HOUR_MS) return false;
    if (Number.isFinite(startedAt) && window.getTime() < startedAt) return false;
    const last = row.last_notified_at ? Date.parse(row.last_notified_at) : Number.NaN;
    return !(Number.isFinite(last) && last >= window.getTime());
  });
}

function hoursSince(iso: string | null, now: Date): number | null {
  if (!iso) return null;
  const at = Date.parse(iso);
  return Number.isNaN(at) ? null : (now.getTime() - at) / HOUR_MS;
}

/** The problems present right now, before the 12-hour repeat limit is applied. */
export function deliveryAlerts(health: DeliveryHealth, now: Date): DeliveryAlert[] {
  const alerts: DeliveryAlert[] = [];

  const weekday = now.getUTCDay();
  const limit = weekday === 0 || weekday === 6 ? RSS_STALE_WEEKEND_HOURS : RSS_STALE_WEEKDAY_HOURS;
  const rssAge = hoursSince(health.rss_last_inserted_at, now);
  if (rssAge === null || rssAge >= limit) {
    alerts.push({
      kind: 'rss-stale',
      summary: rssAge === null
        ? 'No RSS article has ever been inserted.'
        : `No new RSS article for ${Math.floor(rssAge)} hours (limit ${limit}).`,
      lines: [
        `Last RSS insert: ${health.rss_last_inserted_at ?? 'never'}`,
        'The fetch-rss-news job may still report success: check its records_inserted and errors in the cron monitor.',
      ],
    });
  }

  const late = lateSubscribers(health, now);
  if (late.length > 0) {
    alerts.push({
      kind: 'digest-overdue',
      summary: `${late.length} of ${health.active_digest_subscriptions} digest subscriber${health.active_digest_subscriptions === 1 ? '' : 's'} got no digest on time.`,
      lines: late.map((row) => `${row.id} · ${row.frequency} · last digest ${row.last_notified_at ?? 'never'}`),
    });
  }
  return alerts;
}

/** True when this kind was not emailed within the repeat window. */
export function alertIsDue(lastSentAt: string | null | undefined, now: Date): boolean {
  const age = hoursSince(lastSentAt ?? null, now);
  return age === null || age >= DELIVERY_ALERT_REPEAT_HOURS;
}
