import { request } from '@/api/http';
import type { CreateReviewDto, ReviewResponse } from '@/api/generated';
import type { Paginated } from '@/api/types';

/** Rate a completed visit. Once per reservation, by the client who attended. */
export function createReview(
  reservationId: string,
  body: CreateReviewDto,
): Promise<ReviewResponse> {
  return request<ReviewResponse>(`/reservations/${reservationId}/review`, {
    method: 'POST',
    body,
    auth: true,
  });
}

/**
 * A provider's public reviews, newest first.
 *
 * Unauthenticated — the provider page is public and so is this. Separate from
 * the profile fetch on purpose: the profile carries the aggregate, which is
 * what the header renders, and the list is only fetched when someone asks to
 * read it.
 */
export function getProviderReviews(
  username: string,
  params: { page?: number; limit?: number } = {},
): Promise<Paginated<ReviewResponse>> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return request<Paginated<ReviewResponse>>(
    `/public/providers/${encodeURIComponent(username)}/reviews${qs ? `?${qs}` : ''}`,
  );
}
