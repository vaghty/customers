import { request } from '@/api/http';
import type { SearchParams, SearchResults, Vertical } from '@/api/types';

/**
 * Discovery — the third booking channel.
 *
 * The other two are a link a provider shares and a link a client already has.
 * This is the only one where somebody who has never heard of a specific salon
 * can arrive and book, which is what makes Vaghty a marketplace rather than a
 * booking tool a salon happens to use.
 *
 * Unauthenticated on purpose: browsing must work before signing in, or the
 * home page asks for a phone number before it has given anyone a reason.
 */

export function getVerticals(options?: {
  signal?: AbortSignal;
}): Promise<Vertical[]> {
  return request<Vertical[]>('/public/verticals', { signal: options?.signal });
}

export function search(
  params: SearchParams,
  options?: { signal?: AbortSignal },
): Promise<SearchResults> {
  const query = new URLSearchParams();
  // `q` has a 2-character server minimum; sending a single character is a
  // 422 rather than a narrower search, so it is dropped instead.
  if (params.q && params.q.length >= 2) query.set('q', params.q);
  if (params.vertical) query.set('vertical', params.vertical);
  if (params.city) query.set('city', params.city);
  if (params.sort) query.set('sort', params.sort);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));

  const suffix = query.toString();
  return request<SearchResults>(
    `/public/search${suffix ? `?${suffix}` : ''}`,
    { signal: options?.signal },
  );
}
