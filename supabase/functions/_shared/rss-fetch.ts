/** A slow publisher cannot hold the entire feed run open. */
export async function fetchFeedXml(url: string, fetchImpl: typeof fetch = fetch, timeoutMs = 5_000): Promise<string> {
  const response = await fetchImpl(url, {
    headers: { 'User-Agent': 'DigibastionBot/1.0 (+https://www.digibastion.com)', Accept: 'application/rss+xml, application/xml, text/xml, application/atom+xml, */*' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.text();
}

export async function forEachConcurrent<T>(values: T[], concurrency: number, work: (value: T) => Promise<void>): Promise<void> {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, values.length) }, async () => {
    while (next < values.length) {
      const value = values[next++];
      await work(value);
    }
  }));
}