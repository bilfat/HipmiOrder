'use client';

import { useEffect, useRef } from 'react';

interface UseAutoRefreshOptions {
  intervalMs?: number;
  paused?: boolean;
}

/**
 * Runs a silent background refresh callback on a fixed interval while the
 * document tab is visible and not paused (e.g., when a modal is open).
 */
export function useAutoRefresh(
  onRefresh: () => void,
  { intervalMs = 10_000, paused = false }: UseAutoRefreshOptions = {}
) {
  const callbackRef = useRef(onRefresh);

  useEffect(() => {
    callbackRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (paused) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        callbackRef.current();
      }
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        callbackRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [intervalMs, paused]);
}

