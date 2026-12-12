/** A quiet day is credible only when successful RSS observations cover the period. */
export function newsletterCoverage(start: string, end: string, successfulRuns: string[]): 'complete' | 'incomplete' {
  const from = Date.parse(start);
  const to = Date.parse(end);
  const tolerance = 2 * 3_600_000;
  const times = successfulRuns.map(Date.parse).filter((time) => Number.isFinite(time) && time >= from - tolerance && time <= to).sort((a, b) => a - b);
  if (!times.length || times[0] > from + tolerance || times[times.length - 1] < to - tolerance) return 'incomplete';
  return times.some((time, index) => index > 0 && time - times[index - 1] > tolerance) ? 'incomplete' : 'complete';
}