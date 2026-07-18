import { useCallback, useEffect, useRef, useState } from 'react';
import { getProvider } from '@/api/public';
import { ApiError } from '@/api/errors';
import type { PublicProviderResponse } from '@/api/types';
import { strings } from '@/lib/strings';

interface UseProviderState {
  data: PublicProviderResponse | null;
  error: ApiError | null;
  loading: boolean;
}

interface UseProviderResult extends UseProviderState {
  refetch: () => void;
}

export function useProvider(username: string): UseProviderResult {
  const [state, setState] = useState<UseProviderState>({
    data: null,
    error: null,
    loading: true,
  });
  const [tick, setTick] = useState(0);
  const keyRef = useRef('');

  useEffect(() => {
    const isNewKey = keyRef.current !== username;
    keyRef.current = username;
    const controller = new AbortController();

    setState((prev) => ({
      data: isNewKey ? null : prev.data,
      error: null,
      loading: isNewKey,
    }));

    getProvider(username, { signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((err: unknown) => {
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
  }, [username, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, refetch };
}
