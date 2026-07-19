import { API_BASE_URL } from '@/lib/env';
import { ApiError } from '@/api/errors';
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from '@/auth/tokenStore';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

interface ErrorResponseBody {
  error?: {
    code?: string;
    message?: string;
    details?: string[];
  };
}

const authFailureListeners = new Set<() => void>();

/** Subscribed by the session layer to force a sign-out when refresh fails. */
export function onAuthFailure(listener: () => void): () => void {
  authFailureListeners.add(listener);
  return () => authFailureListeners.delete(listener);
}

type Reachability = 'reachable' | 'unreachable';

const reachabilityListeners = new Set<(state: Reachability) => void>();

/**
 * Subscribed by `useConnectivity` to drive the offline banner.
 *
 * Reaching the API is the only connectivity signal worth trusting here.
 * `navigator.onLine` reports whether the device has a network interface with a
 * route, which on the networks this app runs over — captive portals, filtered
 * ISPs, mobile data that attaches but does not route — is routinely `true` while
 * every request fails. Its useful signal is the negative one; `useConnectivity`
 * combines both.
 *
 * Lives here, alongside `onAuthFailure`, so `api/` stays free of React imports.
 */
export function onReachabilityChange(
  listener: (state: Reachability) => void,
): () => void {
  reachabilityListeners.add(listener);
  return () => reachabilityListeners.delete(listener);
}

function emitReachability(state: Reachability): void {
  for (const listener of reachabilityListeners) {
    listener(state);
  }
}

async function rawRequest<T>(
  path: string,
  options: RequestOptions,
): Promise<T> {
  const headers: Record<string, string> = { 'x-lang': 'fa' };

  // Only declare a JSON content-type when a JSON body is actually being sent.
  // A bodyless POST that still announces `application/json` is rejected
  // outright by Fastify ("Body cannot be empty when content-type is set to
  // 'application/json'"), which surfaces as a 500 on every no-body endpoint —
  // cancel, calendar-feed rotate, confirm. Omitting the header on a bodyless
  // request is also simply correct HTTP.
  //
  // FormData is excluded for a different reason: the browser must set the
  // multipart boundary itself, and a hand-set content-type would produce a
  // request the server cannot parse.
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
  }

  if (options.auth) {
    const token = getAccessToken();
    if (token) {
      headers['authorization'] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    // Network failure / offline / DNS / CORS — also caught here on an
    // intentional AbortController.abort(); callers guard on signal.aborted
    // before surfacing, so an aborted request never reaches the UI.
    //
    // An abort is not evidence the API is unreachable, so it must not flip the
    // offline banner on — day-switching in the timetable aborts in-flight
    // requests constantly.
    if (!options.signal?.aborted) {
      emitReachability('unreachable');
    }
    throw new ApiError({
      code: 'NETWORK_ERROR',
      status: 0,
      message: 'ارتباط با سرور برقرار نشد.',
    });
  }

  // Any answer at all — including a 4xx or 5xx — proves the API is reachable.
  emitReachability('reachable');

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    let body: ErrorResponseBody | null = null;
    try {
      body = (await response.json()) as ErrorResponseBody;
    } catch {
      body = null;
    }
    throw new ApiError({
      code: body?.error?.code ?? 'UNKNOWN',
      status: response.status,
      message: body?.error?.message ?? 'خطای غیرمنتظره‌ای رخ داد.',
      details: body?.error?.details,
    });
  }

  return (await response.json()) as T;
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return false;
  }
  try {
    const result = await rawRequest<{
      accessToken: string;
      refreshToken: string;
    }>('/auth/refresh', { method: 'POST', body: { refreshToken } });
    setTokens(result);
    return true;
  } catch {
    clearTokens();
    for (const listener of authFailureListeners) {
      listener();
    }
    return false;
  }
}

export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && options.auth) {
      refreshInFlight ??= refreshTokens().finally(() => {
        refreshInFlight = null;
      });
      const refreshed = await refreshInFlight;
      if (refreshed) {
        return await rawRequest<T>(path, options);
      }
    }
    throw error;
  }
}
