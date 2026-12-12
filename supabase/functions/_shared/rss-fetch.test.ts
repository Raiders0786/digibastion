import { describe, expect, it } from 'vitest';
import { fetchFeedXml, forEachConcurrent } from './rss-fetch';

describe('RSS publisher isolation', () => {
  it('times out a stuck publisher', async () => {
    const stuck = ((_url: unknown, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new Error('timed out')), { once: true });
    })) as typeof fetch;
    await expect(fetchFeedXml('https://example.com/rss', stuck, 10)).rejects.toThrow('timed out');
  });
  it('bounds concurrency while processing all publishers', async () => {
    let active = 0;
    let peak = 0;
    const processed: number[] = [];
    await forEachConcurrent([1, 2, 3, 4, 5], 3, async (value) => {
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setTimeout(resolve, 1));
      processed.push(value);
      active--;
    });
    expect(peak).toBe(3);
    expect(processed.sort()).toEqual([1, 2, 3, 4, 5]);
  });
});