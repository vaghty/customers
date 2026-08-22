const ACCESS_TOKEN_KEY = 'vaghty.at';
const REFRESH_TOKEN_KEY = 'vaghty.rt';

// ---------------------------------------------------------------------------
// RATIFIED 2026-08-22 (roadmap W0-5). Both tokens stay in localStorage.
//
// This was an open drift in the codebase: docs/clients-redesign-roadmap.md C0-1
// asked for either a move to a memory-only access token or a recorded decision,
// and neither had happened. This comment is the decision. It is not a
// restatement of the status quo — it is the sign-off that closes the item, and
// the reasoning is written down so a future reader can overturn it on evidence
// rather than on taste.
//
// WHAT WE GET
// Both tokens are persisted so the session survives a full page reload with no
// refresh round-trip: the stored access token authenticates requests
// immediately, and the http layer transparently refreshes it on a 401.
//
// WHAT WE PAY
// A stored XSS payload could read either token. That is the whole exposure, and
// it is real.
//
// WHY WE ACCEPT IT
//  1. The memory-only alternative does not remove the exposure, it relocates
//     it. The refresh token must still be persisted for reload survival, and an
//     XSS payload that can read localStorage can simply call /auth/refresh with
//     it and mint a fresh access token. Moving the access token to memory buys
//     a ~15-minute window against an attacker who is already executing script
//     in the origin. The honest description of that is a speed bump.
//  2. The refresh token's blast radius is bounded server-side by
//     rotation-on-use plus reuse detection — a stolen token is single-use, and
//     using it after the legitimate client already has invalidates the family.
//     That is the control actually doing the work here.
//  3. The genuine fix is httpOnly, Secure, SameSite cookies, which needs the
//     API and the app on a common registrable domain plus CSRF handling. That
//     is a backend change, not a tokenStore change, and it is the right
//     migration to make — see WHEN TO REVISIT.
//
// WHEN TO REVISIT — any one of these invalidates the reasoning above:
//  - the app gains third-party script (analytics, tag manager, chat widget, an
//    ad pixel). Every one of those is a new XSS surface owned by someone else,
//    and W6-3's analytics work is the first scheduled trigger.
//  - the app renders user-supplied HTML anywhere.
//  - api.vaghty.com and vaghty.com end up on a shared registrable domain,
//    which makes the cookie migration cheap enough to just do.
// ---------------------------------------------------------------------------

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
