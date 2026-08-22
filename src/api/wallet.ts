import { request } from '@/api/http';
import type { WalletBalanceResponse, WalletLedgerResponse } from '@/api/types';

/**
 * The client's wallet.
 *
 * ── WHY A CLIENT HAS A WALLET AT ALL ──────────────────────────────────────
 *
 * A refund in this product does not go back to the card. A card reversal in
 * Iran takes days and sometimes needs the client to chase their bank; a wallet
 * credit is immediate and spendable on the next booking. So when a
 * cancellation returns money, or a provider no-shows and compensation is
 * issued, the money lands here.
 *
 * That makes this screen load-bearing rather than a nicety: if a client
 * cancels, sees "refunded", and then cannot find the money anywhere in the
 * app, the product has taken their money and told them nothing.
 */
export function getWallet(options?: {
  signal?: AbortSignal;
}): Promise<WalletBalanceResponse> {
  return request<WalletBalanceResponse>('/clients/me/wallet', {
    auth: true,
    signal: options?.signal,
  });
}

export function getWalletLedger(
  params: { page?: number; limit?: number } = {},
  options?: { signal?: AbortSignal },
): Promise<WalletLedgerResponse> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const suffix = query.toString();

  return request<WalletLedgerResponse>(
    `/clients/me/wallet/ledger${suffix ? `?${suffix}` : ''}`,
    { auth: true, signal: options?.signal },
  );
}
