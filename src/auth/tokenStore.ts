const REFRESH_TOKEN_KEY = 'uranium.rt';

// Access token: memory-only — never touches localStorage, so a stored XSS
// payload can't read it from disk/devtools storage inspection after the fact.
// Refresh token: localStorage (a plain fetch app has no cookie-based
// alternative without CORS/SameSite complexity) — the exposure window is
// bounded by rotation-on-use and reuse detection, both enforced server-side.
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(tokens: { accessToken: string; refreshToken: string }): void {
  accessToken = tokens.accessToken;
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearTokens(): void {
  accessToken = null;
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}
