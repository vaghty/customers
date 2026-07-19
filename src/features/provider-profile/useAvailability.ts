import { useCallback, useEffect, useRef, useState } from 'react';
import { getAvailability } from '@/api/public';
import { ApiError } from '@/api/errors';
import type { DayAvailabilityResponse } from '@/api/types';
import { strings } from '@/lib/strings';
import { usePolling } from '@/lib/usePolling';
import { useConnectivity } from '@/lib/useConnectivity';

const POLL_INTERVAL_MS = 20_000;

interface UseAvailabilityState {
  data: DayAvailabilityResponse | null;
  error: ApiError | null;
  loading: boolean;
}

interface UseAvailabilityResult extends UseAvailabilityState {
  refetch: () => void;
}

export function useAvailability(
  username: string,
  date: string,
): UseAvailabilityResult {
  const [state, setState] = useState<UseAvailabilityState>({
    data: null,
    error: null,
    loading: true,
  });
  const [tick, setTick] = useState(0);
  const keyRef = useRef('');

  useEffect(() => {
    const key = `${username}:${date}`;
    const isNewKey = keyRef.current !== key;
    keyRef.current = key;
    const controller = new AbortController();

    // Keep stale rows visible during a background poll/refetch; only the
    // first fetch of a new (username, date) key shows a skeleton.
    setState((prev) => ({
      data: isNewKey ? null : prev.data,
      error: null,
      loading: isNewKey,
    }));

    getAvailability(username, date, { signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((err: unknown) => {
        // rawRequest's fetch catch is bare, so an intentional abort() surfaces
        // as ApiError('UNKNOWN') too — check the signal first or a day change
        // would flash a spurious "connection failed" error.
        if (controller.signal.aborted) return;
        const apiError =
          err instanceof ApiError
            ? err
            : new ApiError({
                code: 'UNKNOWN',
                status: 0,
                message: strings.errors.UNKNOWN,
              });
        setState((prev) => ({
          data: prev.data,
          error: apiError,
          loading: false,
        }));
      });

    return () => controller.abort();
  }, [username, date, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);
  // Paused while the API is unreachable: a phone out of coverage would
  // otherwise fire a doomed request every 20 seconds. The hook fires an
  // immediate catch-up call the moment connectivity returns, so the timetable
  // refreshes on reconnect rather than after a full interval.
  const connectivity = useConnectivity();
  usePolling(refetch, POLL_INTERVAL_MS, {
    enabled: connectivity === 'online',
  });

  return { ...state, refetch };
}
