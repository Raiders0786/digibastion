import { describe, expect, it } from 'vitest';
import { executionIsStale, isDeliveryOverdue, recoveryWeeklyDate } from './delivery-recovery';

const now = new Date('2026-12-12T10:13:00Z');
const zone = { kind: 'offset' as const, offsetMinutes: 0 };
describe('delivery recovery', () => {
  it('recovers the missed weekly with only the latest completed week', () => {
    expect(recoveryWeeklyDate(now, zone, 0, '2026-10-18T09:00:05.367Z')).toBe('2026-12-07');
  });
  it('does not move a healthy weekly subscriber off their chosen day', () => {
    expect(recoveryWeeklyDate(now, zone, 0, '2026-12-06T09:00:00Z')).toBeNull();
  });
  it('recognizes the reported daily outage', () => {
    expect(isDeliveryOverdue('2026-10-24T09:00:06Z', 'daily', now)).toBe(true);
    expect(isDeliveryOverdue('2026-12-12T09:00:06Z', 'daily', now)).toBe(false);
  });
  it('does not label absent executions healthy', () => {
    expect(executionIsStale([], now)).toBe(true);
    expect(executionIsStale([{ jobname: 'cron-monitor-hourly', active: true, last_run: now.toISOString() }], now)).toBe(true);
  });
  it('requires recent RSS and newsletter execution independently', () => {
    const rss = { jobname: 'fetch-rss-news-hourly', active: true, last_run: now.toISOString() };
    expect(executionIsStale([rss], now)).toBe(true);
    expect(executionIsStale([rss, { jobname: 'send-newsletters-15', active: true, last_run: now.toISOString() }], now)).toBe(false);
  });
});