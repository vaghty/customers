import { request } from '@/api/http';
import type {
  PaymentResponse,
  VerifyPaymentDto,
  VerifyPaymentResponse,
} from '@/api/types';

export function getPayment(id: string): Promise<PaymentResponse> {
  return request<PaymentResponse>(`/payments/${id}`, { auth: true });
}

/**
 * Verify a returning payer's gateway token, server-to-server.
 *
 * ── WHERE THIS SITS IN THE FLOW ───────────────────────────────────────────
 *
 * The gateway returns the payer to `/payment/callback` on this origin —
 * Vandar requires the callback URL to be on the registered domain, so it is a
 * page here rather than an API route. The page shows something immediately,
 * then calls this, and the server asks the gateway what actually happened.
 *
 * The token in the URL proves nothing: it is a lookup key. Everything that
 * decides whether a booking is paid happens on the server against the
 * gateway's own API.
 *
 * ── NOT AUTHENTICATED, DELIBERATELY ───────────────────────────────────────
 *
 * The payer may have no live session when they come back. On iOS the
 * gateway's return opens in Safari rather than in an installed PWA, and the
 * two do not share storage — requiring a bearer token here would strand
 * exactly the payers whose money has already moved.
 */
export function verifyPayment(
  gateway: string,
  body: VerifyPaymentDto,
): Promise<VerifyPaymentResponse> {
  return request<VerifyPaymentResponse>(
    `/payments/verify/${encodeURIComponent(gateway)}`,
    { method: 'POST', body },
  );
}
