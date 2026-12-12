import { describe, expect, it } from 'vitest';
import { newsletterCoverage } from './newsletter-coverage';

const start = '2026-12-11T00:00:00Z';
const end = '2026-12-12T00:00:00Z';
const hourly = Array.from({ length: 24 }, (_, hour) => `2026-12-11T${String(hour).padStart(2, '0')}:15:00Z`);
describe('newsletter coverage', () => {
  it('does not call the reported stopped-ingestion day complete', () => {
    expect(newsletterCoverage(start, end, [])).toBe('incomplete');
    expect(newsletterCoverage(start, end, ['2026-12-12T10:17:00Z'])).toBe('incomplete');
  });
  it('recognizes hourly observations across the whole period', () => {
    expect(newsletterCoverage(start, end, hourly)).toBe('complete');
  });
  it('detects a gap even when the first and last runs succeeded', () => {
    expect(newsletterCoverage(start, end, [hourly[0], hourly[23]])).toBe('incomplete');
  });
});