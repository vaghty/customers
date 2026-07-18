import { useCallback, useEffect, useRef, useState } from 'react';
import { getMyReservations } from '@/api/clients';
import { ApiError } from '@/api/errors';
import type { ClientReservationItem } from '@/api/types';
import { strings } from '@/lib/strings';

const PAGE_LIMIT = 20;

interface ReservationsState {
  items: ClientReservationItem[];
  total: number;
  loading: boolean;
  error: ApiError | null;
}

interface UseReservationsResult {
  items: ClientReservationItem[];
  total: number;
  loading: boolean;
  loadingMore: boolean;
  error: ApiError | null;
  hasMore: boolean;
  loadMore: () => void;
  refetch: () => void;
}

function toApiError(err: unknown): ApiError {
  return err instanceof ApiError
    ? err
    : new ApiError({
        code: 'UNKNOWN',
        status: 0,
        message: strings.errors.UNKNOWN,
      });
}

/**
 * Paginated, appending reservation list — distinct from the
 * replace-on-refetch shape of `useProvider`/`useAvailability` because
 * "load more" must accumulate pages, while `refetch()` (used after a row
 * action) resets back to a fresh page 1.
 */
export function useReservations(): UseReservationsResult {
  const [state, setState] = useState<ReservationsState>({
    items: [],
    total: 0,
    loading: true,
    error: null,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [refetchTick, setRefetchTick] = useState(0);
  const pageRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();

    // Every dep-array tick bump is an explicit, genuinely-new page-1 fetch
    // (initial mount or an action's refetch()), not state derivable during
    // render — the linter's heuristic can't see that and flags it anyway.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((prev) => ({ ...prev, loading: true, error: null }));

    getMyReservations(
      { page: 1, limit: PAGE_LIMIT },
      { signal: controller.signal },
    )
      .then((res) => {
        pageRef.current = res.page;
        setState({
          items: res.items,
          total: res.total,
          loading: false,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error: toApiError(err),
        }));
      });

    return () => controller.abort();
  }, [refetchTick]);

  const loadMore = useCallback(() => {
    if (loadingMore) return;
    const nextPage = pageRef.current + 1;
    setLoadingMore(true);

    getMyReservations({ page: nextPage, limit: PAGE_LIMIT })
      .then((res) => {
        pageRef.current = res.page;
        setState((prev) => ({
          ...prev,
          items: [...prev.items, ...res.items],
          total: res.total,
        }));
        setLoadingMore(false);
      })
      .catch((err: unknown) => {
        setState((prev) => ({ ...prev, error: toApiError(err) }));
        setLoadingMore(false);
      });
  }, [loadingMore]);

  const refetch = useCallback(() => setRefetchTick((t) => t + 1), []);

  return {
    items: state.items,
    total: state.total,
    loading: state.loading,
    loadingMore,
    error: state.error,
    hasMore: state.items.length < state.total,
    loadMore,
    refetch,
  };
}
