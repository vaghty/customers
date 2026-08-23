import { request } from '@/api/http';
import type {
  ClientResponse,
  CredibilityResponse,
  UpdateClientRequest,
  GetClientReservationsParams,
  ClientReservationsResponse,
} from '@/api/types';

export function getMe(): Promise<ClientResponse> {
  return request<ClientResponse>('/clients/me', { auth: true });
}

/**
 * The caller's own reliability record.
 *
 * Read on the account screen and consulted by the booking flow when a quote
 * comes back with `floorReason: 'credibility'` — the quote says the floor is
 * the client's own history, this says how many strikes are behind it and when
 * the oldest one ages out. Neither is useful alone: a reason with no end date
 * is a punishment, and a date with no reason is a mystery.
 */
export function getMyCredibility(options?: {
  signal?: AbortSignal;
}): Promise<CredibilityResponse> {
  return request<CredibilityResponse>('/clients/me/credibility', {
    auth: true,
    signal: options?.signal,
  });
}

export function updateMe(body: UpdateClientRequest): Promise<ClientResponse> {
  return request<ClientResponse>('/clients/me', {
    method: 'PATCH',
    body,
    auth: true,
  });
}

export function getMyReservations(
  params: GetClientReservationsParams,
  options?: { signal?: AbortSignal },
): Promise<ClientReservationsResponse> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.status !== undefined) query.set('status', params.status);
  const suffix = query.toString();
  return request<ClientReservationsResponse>(
    `/clients/me/reservations${suffix ? `?${suffix}` : ''}`,
    { signal: options?.signal, auth: true },
  );
}
