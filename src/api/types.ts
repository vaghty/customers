// A.1 Auth

export interface RequestOtpRequest {
  phone: string;
  role: 'client';
}

export interface RequestOtpResponse {
  expiresInSeconds: number;
}

export interface VerifyOtpRequest {
  phone: string;
  role: 'client';
  code: string;
}

export interface VerifyOtpResponse {
  accessToken: string;
  refreshToken: string;
  profileComplete: boolean;
  role: 'client';
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

// A.2 Public

export type ProviderCategory =
  'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';

export interface ProviderPhoto {
  id: string;
  url: string;
  sortOrder: number;
}

export interface PublicService {
  id: string;
  name: string;
  durationMin: number;
  priceRial: number;
}

export interface PublicProviderResponse {
  username: string;
  displayName: string;
  category: ProviderCategory;
  bio: string | null;
  address: string | null;
  photos: ProviderPhoto[];
  services: PublicService[];
}

export interface TimeInterval {
  start: string;
  end: string;
}

export interface DayAvailabilityResponse {
  date: string;
  open: TimeInterval[];
  busy: TimeInterval[];
  free: TimeInterval[];
}

export interface NextAvailableResponse {
  startTime: string | null;
}

// A.3 Client account

export interface ClientResponse {
  id: string;
  phone: string;
  name: string | null;
  preferredLang: 'en' | 'fa';
  createdAt: string;
}

export interface UpdateClientRequest {
  name?: string;
  preferredLang?: 'en' | 'fa';
}

export type ReservationStatus =
  | 'held'
  | 'confirmed'
  | 'completed'
  | 'no_show_client'
  | 'no_show_provider'
  | 'cancelled_client'
  | 'cancelled_provider';

export interface ClientReservationItem {
  id: string;
  status: ReservationStatus;
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  providerDisplayName: string;
  providerUsername: string;
  providerAddress: string | null;
  providerPhone?: string;
}

export interface GetClientReservationsParams {
  page?: number;
  limit?: number;
  status?: ReservationStatus;
}

export interface ClientReservationsResponse {
  items: ClientReservationItem[];
  total: number;
  page: number;
  limit: number;
}

// A.4 Reservations

export interface CreateReservationRequest {
  providerUsername: string;
  serviceIds: string[];
  startTime: string;
}

export interface CreateReservationResponse {
  id: string;
  /** `confirmed` when the booking cost nothing — the backend confirms a free
   *  reservation on creation, because there is no payment to wait for. */
  status: 'held' | 'confirmed';
  /** Null for a free booking: a confirmed reservation has no hold deadline. */
  expiresAt: string | null;
  totalPriceRial: number;
  totalDurationMin: number;
}

export interface ReservationLineItem {
  serviceId: string;
  name: string;
  durationMin: number;
  priceRial: number;
}

export interface ReservationDetailResponse {
  id: string;
  status: ReservationStatus;
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  providerId: string;
  providerDisplayName: string;
  providerUsername: string;
  providerAddress: string | null;
  providerPhone?: string;
  clientId: string;
  clientName: string | null;
  clientPhone?: string;
  lineItems: ReservationLineItem[];
}

export interface ConfirmReservationResponse {
  redirectUrl: string;
}

export interface DisputeReservationRequest {
  reason: string;
}

// A.5 Payments

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';

export interface PaymentResponse {
  id: string;
  reservationId: string;
  gateway: string;
  amountRial: number;
  status: PaymentStatus;
  gatewayReference: string | null;
  gatewayVerificationRef: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

/**
 * Platform capabilities, read at boot from GET /public/config.
 *
 * Never hardcoded: "payments are off" is a temporary state, and a cached
 * build that assumed it would keep refusing paid bookings after the gateway
 * went live.
 */
export interface PublicConfigResponse {
  paymentsEnabled: boolean;
  bookingFeeRial: number;
}
