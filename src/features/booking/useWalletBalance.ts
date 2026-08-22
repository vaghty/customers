import { getWallet } from '@/api/wallet';
import type { WalletBalanceResponse } from '@/api/types';
import { useResource } from '@/application/resource';

/**
 * The caller's spendable credit, for the checkout sheet.
 *
 * Shares a cache key with the wallet panel, so opening checkout after visiting
 * the wallet tab costs no request. `enabled` is false for an anonymous
 * visitor — the provider page is public, and firing an authenticated request
 * there would 401 on every view.
 */
export function useWalletBalance(enabled: boolean) {
  return useResource<WalletBalanceResponse>(
    enabled ? '/clients/me/wallet' : null,
    () => getWallet(),
    { staleMs: 60_000, enabled },
  );
}
