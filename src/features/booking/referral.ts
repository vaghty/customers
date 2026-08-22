const REF_PARAM = 'ref';
const STORAGE_KEY = 'vaghty.ref';

interface StoredReferral {
  token: string;
  /** The provider whose page carried the link. */
  username: string;
}

/**
 * The provider's 0%-commission deeplink token, carried from the URL to the
 * booking request.
 *
 * ── WHY THIS FILE HAS TO EXIST ────────────────────────────────────────────
 *
 * A provider shares `https://…/their-username?ref=<token>`. A booking that
 * presents that token costs them no commission; one that does not, does. The
 * server has accepted `deeplinkToken` on `POST /reservations` since the money
 * pivot — this app simply never read the parameter, so every link a provider
 * shared was billed exactly like an anonymous arrival. The feature existed
 * end to end except for the six lines that pick the token up.
 *
 * ── WHY sessionStorage, AND WHY THAT DOES NOT BREAK THE CACHING RULE ──────
 *
 * The standing rule is that no API RESPONSE is persisted — a stale slot sells
 * an appointment twice, and a client list must not outlive a sign-out on a
 * resold handset. A referral token is neither: it is a public marketing
 * string that was already in the address bar, it identifies nobody, and it
 * carries no personal data.
 *
 * It does have to survive a reload, though. The booking flow puts an OTP
 * sheet, a gateway redirect and — on iOS — a hand-off between Safari and an
 * installed PWA between arrival and the booking request. In-memory state does
 * not survive those; `sessionStorage` does, and still dies with the tab, so
 * the next person to use the phone inherits nothing.
 *
 * ── WHY IT IS SCOPED TO A USERNAME ────────────────────────────────────────
 *
 * A token only exempts bookings with the provider who issued it — the server
 * enforces that, and rejects a token presented for anyone else. Storing the
 * username alongside means this app does not send a token it already knows
 * will not apply, so a client who follows one salon's link and then browses
 * to another does not have a doomed parameter riding along on that request.
 */

function read(): StoredReferral | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReferral>;
    if (typeof parsed.token !== 'string' || typeof parsed.username !== 'string') {
      return null;
    }
    return { token: parsed.token, username: parsed.username };
  } catch {
    // Private mode, disabled site data, or a value someone hand-edited.
    // A referral is an optimisation on the provider's bill, never a
    // precondition for booking — so every failure here is silent.
    return null;
  }
}

/**
 * Reads `?ref=` off the current URL and remembers it for `username`.
 *
 * Called on the provider page. Returns the token when one was captured, so a
 * caller can tell the difference between "no link" and "link seen", but the
 * booking path should use `referralTokenFor()` rather than this return value —
 * the token has to survive a reload that this call will not witness.
 */
export function captureReferral(
  username: string,
  search: string = window.location.search,
): string | null {
  const token = new URLSearchParams(search).get(REF_PARAM);
  if (!token) return null;

  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token, username } satisfies StoredReferral),
    );
  } catch {
    // See read(): never fatal.
  }
  return token;
}

/** The token to send when booking with `username`, or null. */
export function referralTokenFor(username: string): string | null {
  const stored = read();
  if (!stored) return null;
  return stored.username === username ? stored.token : null;
}

/** Called once a booking has been created, so a later booking with the same
 *  provider in the same tab is not attributed to a link the client followed
 *  once. The exemption is for the arrival, not for the tab. */
export function clearReferral(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // See read().
  }
}
