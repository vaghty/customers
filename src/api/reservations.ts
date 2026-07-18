import { request } from '@/api/http';
import type {
  CreateReservationRequest,
  CreateReservationResponse,
  ReservationDetailResponse,
  ConfirmReservationResponse,
  DisputeReservationRequest,
} from '@/api/types';

export function createHold(
  body: CreateReservationRequest,
): Promise<CreateReservationResponse> {
  return request<CreateReservationResponse>('/reservations', {
    method: 'POST',
    body,
    auth: true,
  });
}

export function getReservationDetail(
  id: string,
): Promise<ReservationDetailResponse> {
  return request<ReservationDetailResponse>(`/reservations/${id}`, {
    auth: true,
  });
}

export function confirmReservation(
  id: string,
): Promise<ConfirmReservationResponse> {
  return request<ConfirmReservationResponse>(`/reservations/${id}/confirm`, {
    method: 'POST',
    auth: true,
  });
}

export function releaseHold(id: string): Promise<void> {
  return request<void>(`/reservations/${id}`, { method: 'DELETE', auth: true });
}

export function cancelReservation(id: string): Promise<void> {
  return request<void>(`/reservations/${id}/cancel`, {
    method: 'POST',
    auth: true,
  });
}

export function disputeReservation(
  id: string,
  body: DisputeReservationRequest,
): Promise<unknown> {
  return request<unknown>(`/reservations/${id}/dispute`, {
    method: 'POST',
    body,
    auth: true,
  });
}

export function reportProviderNoShow(id: string): Promise<unknown> {
  return request<unknown>(`/reservations/${id}/report-provider-no-show`, {
    method: 'POST',
    auth: true,
  });
}
