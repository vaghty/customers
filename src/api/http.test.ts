// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onAuthFailure, request } from '@/api/http';
import { ApiError } from '@/api/errors';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from '@/auth/tokenStore';
import { API_BASE_URL } from '@/lib/env';

type FetchArgs = Parameters<typeof fetch>;

const fetchMock = vi.fn<(...args: FetchArgs) => Promise<Response>>();

/** Minimal Response stand-in — rawRequest only reads `ok`, `status`, and `json()`. */
function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

function unparseableResponse(status: number): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.reject(new Error('invalid json')),
  } as unknown as Response;
}

async function expectApiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(ApiError);
    return err as ApiError;
  }
  throw new Error('expected the request to reject with an ApiError');
}

function initOf(callIndex: number): RequestInit | undefined {
  return fetchMock.mock.calls[callIndex]?.[1];
}

function urlOf(callIndex: number): string {
  return fetchMock.mock.calls[callIndex]?.[0] as string;
}

function headersOf(callIndex: number): Record<string, string> | undefined {
  return initOf(callIndex)?.headers as Record<string, string> | undefined;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  clearTokens();
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('request — success & headers', () => {
  it('returns the parsed JSON body and sends the base URL with the fa headers', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { value: 42 }));

    const result = await request<{ value: number }>('/public/providers/x');

    expect(result).toEqual({ value: 42 });
    expect(urlOf(0)).toBe(`${API_BASE_URL}/public/providers/x`);
    // A bodyless GET must not declare a JSON content-type — this previously
    // asserted the opposite, which is what let the bodyless-POST bug through.
    expect(headersOf(0)?.['content-type']).toBeUndefined();
    expect(headersOf(0)?.['x-lang']).toBe('fa');
    expect(headersOf(0)?.['authorization']).toBeUndefined();
  });

  it('attaches a Bearer token when auth is set and a token exists', async () => {
    setTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}));

    await request('/clients/me', { auth: true });

    expect(headersOf(0)?.['authorization']).toBe('Bearer access-1');
  });

  it('omits the Authorization header when auth is set but no token exists', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}));

    await request('/clients/me', { auth: true });

    expect(headersOf(0)?.['authorization']).toBeUndefined();
  });

  it('omits content-type on a bodyless POST', async () => {
    // Regression: Fastify rejects an empty body that still declares
    // `application/json` ("Body cannot be empty..."), which surfaced as a 500
    // on the client-side cancel and confirm endpoints.
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await request('/reservations/abc/cancel', { method: 'POST' });

    expect(headersOf(0)?.['content-type']).toBeUndefined();
    expect(initOf(0)?.body).toBeUndefined();
  });

  it('sets content-type when a body is actually sent', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await request('/reservations/abc/dispute', {
      method: 'POST',
      body: { reason: 'did not show up at all' },
    });

    expect(headersOf(0)?.['content-type']).toBe('application/json');
  });

  it('resolves to undefined on 204 without reading the body', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(204, undefined));

    await expect(
      request('/reservations/abc', { method: 'DELETE' }),
    ).resolves.toBeUndefined();
  });
});

describe('request — error parsing', () => {
  it('throws an ApiError carrying the server code, message, details, and status', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'bad input',
          details: ['name'],
        },
      }),
    );

    const err = await expectApiError(
      request('/clients/me', { method: 'PATCH', body: {} }),
    );

    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.status).toBe(400);
    expect(err.message).toBe('bad input');
    expect(err.details).toEqual(['name']);
  });

  it('falls back to UNKNOWN with a default message on an unparseable error body', async () => {
    fetchMock.mockResolvedValueOnce(unparseableResponse(500));

    const err = await expectApiError(request('/public/x'));

    expect(err.code).toBe('UNKNOWN');
    expect(err.status).toBe(500);
    expect(err.message).toBe('خطای غیرمنتظره‌ای رخ داد.');
  });

  it('maps a network/fetch failure to NETWORK_ERROR with status 0', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('failed to fetch'));

    const err = await expectApiError(request('/public/x'));

    expect(err.code).toBe('NETWORK_ERROR');
    expect(err.status).toBe(0);
  });
});

describe('request — single-flight refresh on 401', () => {
  it('shares one refresh across concurrent 401s and retries each request once', async () => {
    setTokens({ accessToken: 'access-old', refreshToken: 'refresh-old' });
    let refreshCalls = 0;
    const callsPerUrl = new Map<string, number>();

    fetchMock.mockImplementation((input) => {
      const url = input as string;
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return Promise.resolve(
          jsonResponse(200, {
            accessToken: 'access-new',
            refreshToken: 'refresh-new',
          }),
        );
      }
      const seen = (callsPerUrl.get(url) ?? 0) + 1;
      callsPerUrl.set(url, seen);
      if (seen === 1) {
        return Promise.resolve(
          jsonResponse(401, { error: { code: 'UNKNOWN' } }),
        );
      }
      return Promise.resolve(jsonResponse(200, { url }));
    });

    const [a, b] = await Promise.all([
      request<{ url: string }>('/clients/me', { auth: true }),
      request<{ url: string }>('/clients/me/reservations', { auth: true }),
    ]);

    // The headline invariant: two parallel 401s trigger exactly one refresh.
    expect(refreshCalls).toBe(1);
    // 2 initial 401s + 1 shared refresh + 2 retries.
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(a.url).toBe(`${API_BASE_URL}/clients/me`);
    expect(b.url).toBe(`${API_BASE_URL}/clients/me/reservations`);
    // Rotated tokens are stored for subsequent calls.
    expect(getAccessToken()).toBe('access-new');
    expect(getRefreshToken()).toBe('refresh-new');
  });

  it('clears tokens and signals auth failure when the refresh itself fails', async () => {
    setTokens({ accessToken: 'access-old', refreshToken: 'refresh-old' });
    const onFail = vi.fn();
    const unsubscribe = onAuthFailure(onFail);

    fetchMock.mockImplementation((input) => {
      const url = input as string;
      const code = url.endsWith('/auth/refresh')
        ? 'REFRESH_TOKEN_INVALID'
        : 'UNKNOWN';
      return Promise.resolve(jsonResponse(401, { error: { code } }));
    });

    const err = await expectApiError(request('/clients/me', { auth: true }));

    expect(err.status).toBe(401);
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    unsubscribe();
  });

  it('does not attempt a refresh when no refresh token is stored', async () => {
    const onFail = vi.fn();
    const unsubscribe = onAuthFailure(onFail);
    fetchMock.mockResolvedValue(
      jsonResponse(401, { error: { code: 'UNKNOWN' } }),
    );

    const err = await expectApiError(request('/clients/me', { auth: true }));

    expect(err.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1); // initial only — no refresh call
    expect(onFail).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('does not refresh on a 401 for a non-authenticated request', async () => {
    setTokens({ accessToken: 'access-old', refreshToken: 'refresh-old' });
    fetchMock.mockResolvedValue(
      jsonResponse(401, { error: { code: 'UNKNOWN' } }),
    );

    const err = await expectApiError(request('/public/x'));

    expect(err.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
