/**
 * The API contract, as this app names it.
 *
 * ── WHAT CHANGED, AND WHY IT MATTERS ──────────────────────────────────────
 *
 * This file used to be a hand-written mirror of the API. It drifted two
 * generations behind the data model without anything failing: the server had
 * been returning a full money breakdown on every reservation for weeks —
 * deposit, guarantee fee, remainder, cancellation policy — and this file did
 * not mention any of it, so the app could not render a deposit because
 * nothing had told it deposits existed. `PublicConfigResponse` here listed
 * two fields; the real one has ten.
 *
 * It is now a **thin alias layer over `generated.ts`**, which is produced from
 * the API's own OpenAPI document by `yarn openapi` in `api/` and verified in
 * CI by `yarn openapi --check`. A DTO change is now a compile error here
 * instead of a blank space in the UI.
 *
 * ── WHAT IS STILL ALLOWED TO LIVE HERE ────────────────────────────────────
 *
 * 1. **Aliases** that give a server name this app's name — `ClientReservationItem`
 *    for `ClientReservationResponse`. Kept because renaming 40 call sites to
 *    prove a point is not an improvement, and an alias cannot drift.
 * 2. **Types the server does not describe**: query-parameter bags, and the
 *    envelope shapes the generated `Paginated` generic is instantiated into.
 *
 * Anything else — any hand-written shape that mirrors a response body — is a
 * bug waiting for the next DTO change.
 */

import type {
  SearchResultResponse,
  VerticalResponse,
  ClientReservationResponse,
  CreateReservationDto,
  PaymentResponse,
  ProviderResponse,
  PublicProviderResponse as GeneratedPublicProvider,
  RequestOtpDto,
  UpdateClientDto,
  VerifyOtpDto,
  WalletEntryResponse,
} from '@/api/generated';

// Re-exported verbatim: these already carry the names the app uses.
export type {
  AuthTokensResponse,
  CancellationPolicySnapshot,
  CancellationPreviewResponse,
  ClientResponse,
  CredibilityResponse,
  SearchResultResponse,
  VerticalResponse,
  ConfirmReservationResponse,
  CreateReservationResponse,
  DayAvailabilityResponse,
  DisputeReservationDto,
  NextAvailableResponse,
  OtpRequestResponse,
  PaymentResponse,
  ProviderPhotoResponse,
  PublicConfigResponse,
  PublicPhotoResponse,
  PublicProviderResponse,
  PublicServiceResponse,
  QuoteResponse,
  ReservationDetailResponse,
  ReservationLineItemSummary,
  ReservationMoneyResponse,
  SettlementRequestResponse,
  VerifyOtpResponse,
  VerifyPaymentDto,
  VerifyPaymentResponse,
  WalletBalanceResponse,
  WalletEntryResponse,
} from '@/api/generated';

// ── Aliases: the app's vocabulary for a server shape ────────────────────────

export type RequestOtpRequest = RequestOtpDto;
export type VerifyOtpRequest = VerifyOtpDto;
export type UpdateClientRequest = UpdateClientDto;
export type CreateReservationRequest = CreateReservationDto;
export type ClientReservationItem = ClientReservationResponse;
export type PublicService = GeneratedPublicProvider['services'][number];
export type ProviderPhoto = GeneratedPublicProvider['photos'][number];

/**
 * Extracted from the response rather than restated, so adding a category on
 * the server is a compile error at every exhaustive switch in this app
 * instead of a value that silently falls through to a default.
 */
export type ProviderCategory = ProviderResponse['category'];
export type ReservationStatus = ClientReservationResponse['status'];
export type PaymentStatus = PaymentResponse['status'];

// ── Shapes the server does not describe ────────────────────────────────────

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

export interface RequestOtpResponse {
  expiresInSeconds: number;
}

/** A single free/busy window. Returned inline by the availability endpoint. */
export interface TimeInterval {
  start: string;
  end: string;
}

export interface GetClientReservationsParams {
  page?: number;
  limit?: number;
  status?: ReservationStatus;
}

/**
 * The pagination envelope.
 *
 * Declared here rather than taken from `generated.ts` because the OpenAPI
 * document describes `Paginated` as a concrete schema with
 * `items: unknown[][]` — the codegen cannot express the generic the server
 * actually implements. Restating it is four lines and preserves the element
 * type; consuming the generated one would erase it at every call site, which
 * is worse than the drift risk on a shape that has not changed in a year.
 *
 * The three scalar fields are asserted against the generated schema in
 * `types.test.ts`, so a change to the envelope still fails the build.
 */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type ClientReservationsResponse = Paginated<ClientReservationResponse>;

/** The client wallet's movement list. */
export type WalletLedgerResponse = Paginated<WalletEntryResponse>;

// ── Discovery ──────────────────────────────────────────────────────────────

export type Vertical = VerticalResponse;
export type SearchResult = SearchResultResponse;
export type SearchResults = Paginated<SearchResultResponse>;

/**
 * Query bag for `GET /public/search`. Hand-written because the server does
 * not describe query parameters as schemas — the response above is generated.
 *
 * `lat`/`lng`/`radiusKm` are deliberately absent. The endpoint accepts them,
 * but nothing in this app asks for the browser's location yet, and adding the
 * fields before the permission prompt exists would invite a caller to send a
 * lone latitude — which the server rejects as a validation error, because a
 * coordinate is a pair or it is nothing.
 */
export interface SearchParams {
  q?: string;
  vertical?: string;
  city?: string;
  sort?: 'relevance' | 'distance' | 'rating' | 'newest';
  page?: number;
  limit?: number;
}
