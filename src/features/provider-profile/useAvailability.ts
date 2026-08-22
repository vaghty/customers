import { useCallback } from 'react';
import { getAvailability } from '@/api/public';
import { mutate, useResource } from '@/application/resource';
import { ApiError } from '@/api/errors';
import type { DayAvailabilityResponse } from '@/api/types';
import { strings } from '@/lib/strings';
import { usePolling } from '@/lib/usePolling';
import { useConnectivity } from '@/lib/useConnectivity';

const POLL_INTERVAL_MS = 20_000;

interface UseAvailabilityResult {
  data: DayAvailabilityResponse | null;
  error: ApiError | null;
  loading: boolean;
  refetch: () => void;
}

/**
 * A day's bookable slots, polled (D4-T14).
 *
 * ── WHAT CHANGED ──────────────────────────────────────────────────────────
 *
 * This was the last hand-rolled fetch loop in the app — ~60 lines of
 * `useState` plus an `AbortController`, an abort-aware catch, a tick counter
 * for refetch, and a ref comparing the previous key to decide whether to show
 * a skeleton. `useResource` does all five, and the last one better: it keeps
 * the previous key's data visible while a new key loads instead of blanking
 * it, which is the behaviour the old ref was approximating.
 *
 * ── THE ONE RULE THAT SURVIVES THE REWRITE UNCHANGED ──────────────────────
 *
 * `staleMs: 0`. Availability is never served from cache without revalidating,
 * and the 20-second poll stays. A stale "free" slot means a client pays for an
 * appointment somebody else already holds, walks in, and is turned away. Every
 * other resource in this app can tolerate a second of staleness; this one
 * cannot tolerate any, and `useResource` was given a zero-stale mode
 * specifically so this hook could move onto it without giving that up.
 *
 * The error type stays `ApiError` rather than becoming `unknown`, because
 * callers branch on `error.code` to distinguish a closed day from a network
 * failure.
 */
export function useAvailability(
  username: string,
  date: string,
): UseAvailabilityResult {
  // Shaped like the request, so two components showing the same day share one
  // in-flight fetch rather than each firing their own.
  const key = `public/providers/${username}/availability?date=${date}`;

  const { data, error, isLoading } = useResource<DayAvailabilityResponse>(
    key,
    () => getAvailability(username, date),
    { staleMs: 0 },
  );

  const refetch = useCallback(() => mutate(key), [key]);

  // Paused while the API is unreachable: a phone out of coverage would
  // otherwise fire a doomed request every 20 seconds. The hook fires an
  // immediate catch-up call the moment connectivity returns, so the timetable
  // refreshes on reconnect rather than after a full interval.
  const connectivity = useConnectivity();
  usePolling(refetch, POLL_INTERVAL_MS, {
    enabled: connectivity === 'online',
  });

  return {
    data: data ?? null,
    // Normalised at the boundary so callers keep branching on `error.code`.
    // A non-ApiError reaching here means something below the api layer threw,
    // which is indistinguishable from a transport failure to this screen.
    error:
      error === null || error === undefined
        ? null
        : error instanceof ApiError
          ? error
          : new ApiError({
              code: 'UNKNOWN',
              status: 0,
              message: strings.errors.UNKNOWN,
            }),
    loading: isLoading,
    refetch,
  };
}
