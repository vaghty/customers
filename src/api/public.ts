import { request } from '@/api/http';
import type {
  PublicProviderResponse,
  DayAvailabilityResponse,
  NextAvailableResponse,
} from '@/api/types';

export function getProvider(username: string): Promise<PublicProviderResponse> {
  return request<PublicProviderResponse>(`/public/providers/${encodeURIComponent(username)}`);
}

export function getAvailability(
  username: string,
  date: string,
): Promise<DayAvailabilityResponse> {
  const query = new URLSearchParams({ date });
  return request<DayAvailabilityResponse>(
    `/public/providers/${encodeURIComponent(username)}/availability?${query.toString()}`,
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
