import { useEffect, useRef } from 'react';

interface PollingOptions {
  /**
   * Pause polling without unmounting. Treated exactly like a hidden tab: the
   * interval stops, and the transition back to `true` fires an immediate call
   * before restarting rather than waiting out a full interval.
   *
   * Used to stop polling while the API is unreachable — otherwise a phone that
   * walks out of coverage keeps firing doomed requests every 20 seconds, which
   * costs battery and yields nothing but a stream of caught errors.
   */
  enabled?: boolean;
}

/**
 * Visibility-aware interval hook. Polls `callback` every `intervalMs` while
 * the tab is visible; pauses entirely while hidden; fires an immediate
 * extra call (not just a restarted timer) when the tab regains visibility
 * or the window regains focus, so a backgrounded phone doesn't show stale
 * data for up to a full interval after the user returns.
 */
export function usePolling(
  callback: () => void,
  intervalMs: number,
  options: PollingOptions = {},
): void {
  const { enabled = true } = options;
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Tracks the previous value so re-enabling can fire a catch-up call. Kept out
  // of the main effect so that effect still runs once per mount in the common
  // case — folding it in would fire an extra request on every mount, not just
  // on recovery.
  const wasEnabled = useRef(enabled);
  useEffect(() => {
    if (enabled && !wasEnabled.current) {
      callbackRef.current();
    }
    wasEnabled.current = enabled;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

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
  }, [intervalMs, enabled]);
}
