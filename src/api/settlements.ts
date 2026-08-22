import { request } from '@/api/http';
import type { SettlementRequestResponse } from '@/api/types';

/**
 * The remaining balance on a deposit-based booking.
 *
 * A provider marks the visit done and asks for what is still owed; the client
 * gets a link to `/settle/:id`. Until this module existed the client half of
 * that loop was simply missing — the provider dashboard has generated these
 * links since the money model landed, and they resolved to a 404.
 */
export function getSettlementRequest(
  id: string,
): Promise<SettlementRequestResponse> {
  return request<SettlementRequestResponse>(`/settlement-requests/${id}`, {
    auth: true,
  });
}

/**
 * Opens gateway checkout for the balance.
 *
 * Returns the same `{ redirectUrl }` shape as `confirmReservation`, so the
 * settlement page can reuse the existing `pendingReservation` handoff and the
 * `/payment/callback` leg verbatim rather than growing a second return path.
 */
export function paySettlementRequest(
  id: string,
): Promise<{ redirectUrl: string }> {
  return request<{ redirectUrl: string }>(`/settlement-requests/${id}/pay`, {
    method: 'POST',
    auth: true,
  });
}
