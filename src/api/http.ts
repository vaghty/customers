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

async function rawRequest<T>(
  path: string,
  options: RequestOptions,
): Promise<T> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-lang': 'fa',
  };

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
    throw new ApiError({
      code: 'NETWORK_ERROR',
      status: 0,
      message: 'ارتباط با سرور برقرار نشد.',
    });
  }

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
