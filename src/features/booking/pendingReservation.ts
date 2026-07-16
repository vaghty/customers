const RESERVATION_KEY = 'uranium.pendingReservation';
const USERNAME_KEY = 'uranium.lastProviderUsername';

/** Called right before `window.location.assign(redirectUrl)` so the payment
 *  pages can recover the reservation id after the gateway redirect. */
export function save(id: string): void {
  localStorage.setItem(RESERVATION_KEY, id);
}

/** One-shot read: clears the key immediately so a reload mid-poll on
 *  `/payment/success` falls back to the generic-success state instead of
 *  re-fetching the same reservation forever. */
export function take(): string | null {
  const id = localStorage.getItem(RESERVATION_KEY);
  if (id) localStorage.removeItem(RESERVATION_KEY);
  return id;
}

export function saveProviderUsername(username: string): void {
  localStorage.setItem(USERNAME_KEY, username);
}

export function getLastProviderUsername(): string | null {
  return localStorage.getItem(USERNAME_KEY);
}
