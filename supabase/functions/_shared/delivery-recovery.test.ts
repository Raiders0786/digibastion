import { describe, expect, it } from 'vitest';
import { executionIsStale, overdueJobGroups, isDeliveryOverdue, recoveryWeeklyDate, runHealth } from './delivery-recovery';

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
  it('requires every collection, alert and delivery job to have run recently', () => {
    const run = (jobname: string, last_run = now.toISOString()) => ({ jobname, active: true, last_run });
    const all = [
      run('fetch-rss-news-hourly'), run('send-newsletters-15'), run('fetch-quillmonitor-incidents-30min'),
      run('send-critical-alerts-30min'), run('post-telegram-alerts-30min'), run('fetch-web3-incidents-6hourly', '2026-12-12T00:30:00Z'),
    ];
    expect(overdueJobGroups(all, now)).toEqual([]);
    expect(executionIsStale(all, now)).toBe(false);
    expect(overdueJobGroups(all.slice(0, 2), now)).toEqual(['QuillMonitor incidents', 'critical alert emails', 'Telegram alerts', 'Web3 incidents']);
    expect(overdueJobGroups(all.map((job) => job.jobname === 'fetch-quillmonitor-incidents-30min' ? { ...job, active: false } : job), now)).toEqual(['QuillMonitor incidents']);
    expect(overdueJobGroups(all.map((job) => job.jobname === 'fetch-web3-incidents-6hourly' ? run(job.jobname, '2026-10-24T06:30:00Z') : job), now)).toEqual(['Web3 incidents']);
  });
  it('gives a job its full allowance after a restart, and no longer', () => {
    const run = (jobname: string, last_run = now.toISOString()) => ({ jobname, active: true, last_run });
    const afterOutage = [
      run('fetch-rss-news-hourly'), run('send-newsletters-15'), run('fetch-quillmonitor-incidents-30min'),
      run('send-critical-alerts-30min'), run('post-telegram-alerts-30min'), run('fetch-web3-incidents-6hourly', '2026-10-24T06:30:00Z'),
    ];
    expect(overdueJobGroups(afterOutage, now, '2026-12-12T10:03:21Z')).toEqual([]);
    expect(overdueJobGroups(afterOutage, new Date('2026-12-12T23:30:00Z'), '2026-12-12T10:03:21Z')).toContain('Web3 incidents');
    expect(overdueJobGroups(afterOutage.slice(0, 5), now, '2026-12-12T10:03:21Z')).toEqual(['Web3 incidents']);
    expect(overdueJobGroups([], now, '2026-12-12T10:03:21Z')).toHaveLength(6);
  });
});

describe('scheduled run health', () => {
  const job = (jobname: string, consecutive_failures = 0, active = true) => ({ jobname, active, consecutive_failures });
  it('keeps the 13 December alert quiet: 7 scattered gateway errors in 121 runs, all recovered', () => {
    const result = runHealth([job('send-newsletters-15'), job('fetch-rss-news-hourly')], 121, 7);
    expect(result.status).toBe('warning');
    expect(result.message).toContain('recovered on the next run');
  });
  it('is healthy with no failed run', () => {
    expect(runHealth([job('fetch-rss-news-hourly')], 134, 0).status).toBe('healthy');
  });
  it('warns, and names the job, after a single failed last run', () => {
    const result = runHealth([job('fetch-rss-news-hourly', 1)], 134, 1);
    expect(result.status).toBe('warning');
    expect(result.message).toContain('fetch-rss-news-hourly');
  });
  it('is critical when one job fails twice in a row', () => {
    const result = runHealth([job('fetch-rss-news-hourly', 2), job('send-newsletters-15')], 134, 2);
    expect(result.status).toBe('critical');
    expect(result.message).toContain('fetch-rss-news-hourly (last 2 runs)');
  });
  it('ignores a switched-off job that kept failing', () => {
    expect(runHealth([job('old-job', 5, false)], 134, 5).status).toBe('warning');
  });
  it('is critical when more than a fifth of all runs fail', () => {
    expect(runHealth([job('a')], 100, 21).status).toBe('critical');
    expect(runHealth([job('a')], 100, 20).status).toBe('warning');
  });
});
