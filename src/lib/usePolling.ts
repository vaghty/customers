import { useEffect, useRef } from 'react';

/**
 * Visibility-aware interval hook. Polls `callback` every `intervalMs` while
 * the tab is visible; pauses entirely while hidden; fires an immediate
 * extra call (not just a restarted timer) when the tab regains visibility
 * or the window regains focus, so a backgrounded phone doesn't show stale
 * data for up to a full interval after the user returns.
 */
export function usePolling(callback: () => void, intervalMs: number): void {
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    function start() {
      interval ??= setInterval(() => callbackRef.current(), intervalMs);
    }
    function stop() {
      if (interval !== null) {
        clearInterval(interval);
        interval = null;
      }
    }
    function handleVisibilityChange() {
      if (document.hidden) {
        stop();
      } else {
        callbackRef.current();
        start();
      }
    }
    function handleFocus() {
      callbackRef.current();
    }

    if (!document.hidden) {
      start();
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [intervalMs]);
}
