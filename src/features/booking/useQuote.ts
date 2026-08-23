import { useCallback, useState } from 'react';
import { getQuote } from '@/api/public';
import { useResource } from '@/application/resource';
import type { QuoteResponse } from '@/api/types';
import { useSession } from '@/auth/session';

interface UseQuoteResult {
  quote: QuoteResponse | null;
  loading: boolean;
  error: unknown;
  /**
   * Re-price at a chosen deposit. The value is not applied optimistically —
   * the server clamps it into the allowed band and the clamped figure is what
   * the checkout must quote.
   */
  setDeposit: (rial: number) => void;
  /** The deposit currently being asked for, or null while at the floor. */
  depositRial: number | null;
}

/**
 * Prices a basket, and re-prices it when the client moves the deposit slider.
 *
 * ── WHY THE QUOTE IS A RESOURCE AND NOT LOCAL STATE ───────────────────────
 *
 * The same basket gets priced repeatedly — once when the services are picked,
 * again when a slot is chosen, again on every drag of the deposit slider, and
 * again if the sheet is dismissed and reopened. Keying it by
 * `basket + deposit` means all of those share one cached answer and one
 * in-flight request, so reopening the sheet is instant and a drag that
 * returns to a value already visited costs nothing.
 *
 * `staleMs` is 30s rather than 0: unlike availability, a price does not go
 * stale between one second and the next. A provider changing a service price
 * mid-session is caught by the hold, which re-prices server-side and is the
 * only figure that is ever charged.
 *
 * ── WHY THE CACHE KEY CARRIES THE CLIENT'S ID ─────────────────────────────
 *
 * The quote is now priced against the caller's own credibility floor when
 * they are signed in. Two different people therefore get two different
 * answers for the same basket, and the same person gets a different answer
 * before and after signing in — which is exactly what happens mid-booking,
 * because the app lets someone pick a slot first and authenticate at
 * checkout. Without the id in the key, the anonymous quote stays cached and
 * the sheet keeps offering a band the hold will refuse.
 */
export function useQuote(
  username: string,
  serviceIds: string[],
  enabled: boolean,
): UseQuoteResult {
  const [depositRial, setDepositRial] = useState<number | null>(null);
  const { client } = useSession();

  // Sorted so picking A then B and picking B then A share one cache entry —
  // it is the same basket and the server prices it identically.
  const basket = [...serviceIds].sort().join(',');
  const key =
    enabled && basket
      ? `/quote/${username}/${basket}/${depositRial ?? 'floor'}/${client?.id ?? 'anon'}`
      : null;

  const { data, error, isLoading } = useResource<QuoteResponse>(
    key,
    () => getQuote(username, serviceIds, depositRial ?? undefined),
    { staleMs: 30_000 },
  );

  const setDeposit = useCallback((rial: number) => setDepositRial(rial), []);

  return {
    quote: data ?? null,
    loading: isLoading,
    error,
    setDeposit,
    depositRial,
  };
}
