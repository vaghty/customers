const ACCESS_TOKEN_KEY = 'vaghty.at';
const REFRESH_TOKEN_KEY = 'vaghty.rt';

// Both tokens are persisted in localStorage so the session survives a full page
// reload without a refresh round-trip: the stored access token authenticates
// requests immediately, and the http layer transparently refreshes it on a 401.
// Trade-off: a stored XSS payload could read either token. The exposure window
// on the refresh token is bounded by rotation-on-use + reuse detection (both
// enforced server-side); the access token is short-lived (~15 min).

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(tokens: {
  accessToken: string;
  refreshToken: string;
}): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}
