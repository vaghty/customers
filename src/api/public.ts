import { request } from '@/api/http';
import type {
  PublicProviderResponse,
  DayAvailabilityResponse,
  NextAvailableResponse,
  PublicConfigResponse,
  QuoteResponse,
} from '@/api/types';

export function getConfig(options?: {
  signal?: AbortSignal;
}): Promise<PublicConfigResponse> {
  return request<PublicConfigResponse>('/public/config', {
    signal: options?.signal,
  });
}

export function getProvider(
  username: string,
  options?: { signal?: AbortSignal },
): Promise<PublicProviderResponse> {
  return request<PublicProviderResponse>(
    `/public/providers/${encodeURIComponent(username)}`,
    { signal: options?.signal },
  );
}

export function getAvailability(
  username: string,
  date: string,
  options?: { signal?: AbortSignal },
): Promise<DayAvailabilityResponse> {
  const query = new URLSearchParams({ date });
  return request<DayAvailabilityResponse>(
    `/public/providers/${encodeURIComponent(username)}/availability?${query.toString()}`,
    { signal: options?.signal },
  );
}

export function getNextAvailable(
  username: string,
  durationMin: number,
): Promise<NextAvailableResponse> {
  const query = new URLSearchParams({ durationMin: String(durationMin) });
  return request<NextAvailableResponse>(
    `/public/providers/${encodeURIComponent(username)}/next-available?${query.toString()}`,
  );
}

/**
 * Price a basket before committing to it.
 *
 * This is what makes the deposit chooser honest: rather than the app
 * computing `floor × price` and the guarantee fee itself — and drifting from
 * the server the first time a provider sets a per-service floor — every
 * figure on the checkout sheet comes from here. The one arithmetic the client
 * still does is ÷10 for Toman.
 *
 * `depositRial` is optional; omitting it prices the basket at the floor, which
 * is the minimum the provider will accept.
 *
 * ── WHY THIS PUBLIC ENDPOINT IS CALLED WITH `auth: true` ──────────────────
 *
 * The route is unauthenticated and stays reachable without a token. But a
 * signed-in client's own credibility floor can be HIGHER than the provider's,
 * and the hold rejects a deposit below it — so an anonymous quote handed to a
 * penalised client offers them a band the booking will refuse, with an error
 * naming the service rather than the real cause. Sending the token lets the
 * server price against the caller's own record and say so in `floorReason`.
 *
 * `auth: true` attaches the token only when one exists, so an anonymous
 * visitor is unaffected and browsing still works signed out.
 */
export function getQuote(
  username: string,
  serviceIds: string[],
  depositRial?: number,
  options?: { signal?: AbortSignal },
): Promise<QuoteResponse> {
  const query = new URLSearchParams();
  // Repeated key rather than a comma-joined list: that is the shape the
  // endpoint's array validator expects, and a joined string arrives as one
  // malformed id.
  for (const id of serviceIds) query.append('serviceIds', id);
  if (depositRial !== undefined) query.set('depositRial', String(depositRial));

  return request<QuoteResponse>(
    `/public/providers/${encodeURIComponent(username)}/quote?${query.toString()}`,
    { auth: true, signal: options?.signal },
  );
}
