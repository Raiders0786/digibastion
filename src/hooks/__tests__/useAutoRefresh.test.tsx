// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

const setVisibility = (state: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('useAutoRefresh', () => {
  beforeEach(() => { vi.useFakeTimers(); setVisibility('visible'); });
  afterEach(() => { vi.useRealTimers(); });

  it('refreshes every five minutes while the tab is visible', () => {
    const refresh = vi.fn();
    renderHook(() => useAutoRefresh(refresh));
    vi.advanceTimersByTime(299_000);
    expect(refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(refresh).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(300_000);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('skips hidden tabs and refreshes when the visitor comes back', () => {
    const refresh = vi.fn();
    renderHook(() => useAutoRefresh(refresh));
    setVisibility('hidden');
    vi.advanceTimersByTime(600_000);
    expect(refresh).not.toHaveBeenCalled();
    setVisibility('visible');
    expect(refresh).toHaveBeenCalledTimes(1);
    setVisibility('hidden');
    setVisibility('visible');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('stops after unmount', () => {
    const refresh = vi.fn();
    const { unmount } = renderHook(() => useAutoRefresh(refresh));
    unmount();
    vi.advanceTimersByTime(600_000);
    expect(refresh).not.toHaveBeenCalled();
  });
});
