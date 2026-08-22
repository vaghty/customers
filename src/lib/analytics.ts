/**
 * Product instrumentation — the funnel, as a closed set of typed events.
 *
 * final-product §19 defines growth instrumentation and the app had not one
 * event in it, so nothing could answer the question the whole product rests
 * on: of the people who open a provider link, how many reach a paid booking,
 * and where do the rest stop.
 *
 * ── THREE DECISIONS WORTH KEEPING ─────────────────────────────────────────
 *
 * **The event set is a union, not a string.** `track('checkut_started')` is a
 * compile error. An analytics funnel decays the moment two spellings of the
 * same event exist, and it decays silently — the chart just goes flat.
 *
 * **No third-party script, ever.** Not a runtime-dependency argument (though
 * that rule also applies): `src/auth/tokenStore.ts` accepts both tokens in
 * localStorage on the explicit condition that this origin runs no script it
 * did not author, and names analytics as the first thing that would overturn
 * that. A tag manager here would silently invalidate a written security
 * decision. The sink is a function this app calls; if a vendor is ever wanted,
 * the events go to our own backend and it forwards them server-side.
 *
 * **The default sink is a no-op.** There is no analytics endpoint yet. Rather
 * than block instrumentation on that, the call sites land now and the sink is
 * registered when there is somewhere to send events. Wiring the funnel after
 * launch means having no baseline for the launch.
 */

/** Never `any`: a payload is flat, JSON-safe, and free of PII. */
type Scalar = string | number | boolean | null;

/**
 * Every event the app may emit.
 *
 * 🔴 No phone numbers, names, addresses or free text. §20 forbids it, and an
 * analytics pipeline is exactly where PII escapes a product without anyone
 * deciding to send it. Provider *username* is public by design (it is in the
 * URL); reservation id is an opaque uuid.
 */
export type AnalyticsEvent =
  | { name: 'provider_viewed'; providerUsername: string }
  | { name: 'service_selected'; providerUsername: string; serviceCount: number }
  | { name: 'slot_selected'; providerUsername: string }
  | { name: 'jump_used'; providerUsername: string; found: boolean }
  | {
      name: 'hold_created';
      providerUsername: string;
      reservationId: string;
      payableNowRial: number;
    }
  | { name: 'hold_expired'; reservationId: string }
  | { name: 'hold_released'; reservationId: string }
  | { name: 'checkout_started'; reservationId: string }
  | { name: 'payment_succeeded'; reservationId: string }
  | { name: 'payment_failed'; reservationId: string; code: string }
  | { name: 'reservation_cancelled'; reservationId: string }
  | { name: 'reservation_rescheduled'; reservationId: string }
  | { name: 'settlement_paid'; settlementId: string };

export interface AnalyticsEnvelope {
  name: AnalyticsEvent['name'];
  props: Record<string, Scalar>;
  /** Epoch ms, captured at the call site rather than at flush time. */
  at: number;
}

type Sink = (event: AnalyticsEnvelope) => void;

/**
 * Dropped on the floor until a sink is registered.
 *
 * Deliberately silent in production and noisy in dev, so a missing event shows
 * up while someone is working on the flow rather than in a dashboard review
 * three weeks later.
 */
const noopSink: Sink = (event) => {
  if (import.meta.env.DEV) {
    console.debug('[analytics]', event.name, event.props);
  }
};

let sink: Sink = noopSink;

/** Point the funnel at a transport. Call once, from `main.tsx`. */
export function setAnalyticsSink(next: Sink): void {
  sink = next;
}

export function track(event: AnalyticsEvent): void {
  const { name, ...props } = event;
  try {
    sink({ name, props, at: Date.now() });
  } catch {
    // Instrumentation must never be able to break a booking. A sink that
    // throws — a full buffer, a blocked request, an extension interfering —
    // is a lost event and nothing more.
  }
}

/** @internal — resets the sink between test cases. */
export function __resetAnalyticsForTest(): void {
  sink = noopSink;
}
