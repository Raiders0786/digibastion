import { useEffect, useRef } from 'react';

/**
 * Calls `refresh` every `intervalMs` while the tab is visible, and once when
 * the visitor comes back to the tab after at least `minGapMs`. A fallback for
 * pages that also listen for live updates: it keeps them current when the
 * live connection is down.
 */
export function useAutoRefresh(refresh: () => unknown, { intervalMs = 300_000, minGapMs = 60_000, enabled = true } = {}) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    const run = () => {
      if (document.visibilityState !== 'visible') return;
      last = Date.now();
      void refreshRef.current();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last >= minGapMs) run();
    };
    const id = window.setInterval(run, intervalMs);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs, minGapMs]);
}
