import { useEffect, useState } from 'react';
import { getConfig } from '@/api/public';
import type { PublicConfigResponse } from '@/api/types';

interface PlatformConfigState {
  data: PublicConfigResponse | null;
  loading: boolean;
}

/**
 * Platform capabilities, fetched once per page load.
 *
 * Deliberately has no error state: every caller treats a failure as "assume
 * the normal, fully-enabled configuration". Degrading to a *more* permissive
 * UI is safe here because the backend refuses an impossible booking
 * authoritatively (PAYMENTS_DISABLED) — whereas degrading to a more
 * restrictive UI would hide a provider's paid services over a transient
 * network blip.
 */
export function usePlatformConfig(): PlatformConfigState {
  const [data, setData] = useState<PublicConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    getConfig({ signal: controller.signal })
      .then((config) => {
        if (controller.signal.aborted) return;
        setData(config);
      })
      .catch(() => {
        // Intentionally silent — see the note above.
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return { data, loading };
}
