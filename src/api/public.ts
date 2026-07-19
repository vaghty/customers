import { request } from '@/api/http';
import type {
  PublicProviderResponse,
  DayAvailabilityResponse,
  NextAvailableResponse,
  PublicConfigResponse,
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
