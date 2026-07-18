import { request } from '@/api/http';
import type {
  ClientResponse,
  UpdateClientRequest,
  GetClientReservationsParams,
  ClientReservationsResponse,
} from '@/api/types';

export function getMe(): Promise<ClientResponse> {
  return request<ClientResponse>('/clients/me', { auth: true });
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
