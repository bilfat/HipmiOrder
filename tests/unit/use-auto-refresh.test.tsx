import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutoRefresh } from '@/lib/use-auto-refresh';

describe('useAutoRefresh', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls callback every intervalMs when active and pauses when modal open or tab hidden', () => {
    const onTick = vi.fn();

    const { rerender } = renderHook(
      ({ paused }) => useAutoRefresh(onTick, { intervalMs: 10_000, paused }),
      { initialProps: { paused: false } }
    );

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onTick).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onTick).toHaveBeenCalledTimes(2);

    // Pause while modal is open
    rerender({ paused: true });
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(onTick).toHaveBeenCalledTimes(2);

    // Unpause and simulate hidden tab
    rerender({ paused: false });
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onTick).toHaveBeenCalledTimes(2);

    // Tab becomes visible again -> triggers immediate refresh
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(onTick).toHaveBeenCalledTimes(3);
  });
});

