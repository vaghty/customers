import { request } from '@/api/http';
import type {
  CancellationPreviewResponse,
  CreateReservationRequest,
  CreateReservationResponse,
  ReservationDetailResponse,
  ConfirmReservationResponse,
  DisputeReservationDto,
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

/**
 * Moves a confirmed reservation to a new time.
 *
 * The endpoint has existed since the money model landed and nothing called it,
 * while final-product §17 promises the client may move a booking. The server
 * re-checks availability and re-prices, so the client sends only the instant.
 */
export function rescheduleReservation(
  id: string,
  newStartTime: string,
): Promise<ReservationDetailResponse> {
  return request<ReservationDetailResponse>(`/reservations/${id}/reschedule`, {
    method: 'POST',
    body: { newStartTime },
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
  body: DisputeReservationDto,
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

/**
 * What cancelling this reservation would cost, right now.
 *
 * ── WHY A CANCELLATION IS PRICED AND NOT BLOCKED ──────────────────────────
 *
 * The pre-pivot API refused to cancel inside four hours. That did not stop
 * anyone cancelling — it turned their cancellation into a no-show, which is
 * precisely the behaviour this product exists to remove. A client may now
 * always cancel; the tier decides the price.
 *
 * Which makes this endpoint load-bearing rather than a nicety. The four tiers
 * (free / partial / full / no-show), the penalty computed on the deposit
 * FLOOR rather than on what was actually paid, and whether the guarantee fee
 * comes back all live in the pricing engine. A confirmation dialog that says
 * "are you sure?" without those numbers is asking the client to agree to a
 * charge nobody has told them about.
 */
export function getCancellationPreview(
  id: string,
  options?: { signal?: AbortSignal },
): Promise<CancellationPreviewResponse> {
  return request<CancellationPreviewResponse>(
    `/reservations/${id}/cancellation-preview`,
    { auth: true, signal: options?.signal },
  );
}
