import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  __resetAnalyticsForTest,
  setAnalyticsSink,
  track,
  type AnalyticsEnvelope,
} from '@/lib/analytics';

afterEach(() => {
  __resetAnalyticsForTest();
  vi.restoreAllMocks();
});

function capture(): AnalyticsEnvelope[] {
  const seen: AnalyticsEnvelope[] = [];
  setAnalyticsSink((event) => seen.push(event));
  return seen;
}

describe('analytics', () => {
  it('splits the discriminant out of the payload', () => {
    const seen = capture();
    track({ name: 'provider_viewed', providerUsername: 'sara' });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.name).toBe('provider_viewed');
    expect(seen[0]?.props).toEqual({ providerUsername: 'sara' });
    // `name` must not also appear in props, or every sink double-reports it.
    expect(seen[0]?.props).not.toHaveProperty('name');
  });

  it('stamps the time at the call site', () => {
    const seen = capture();
    const before = Date.now();
    track({ name: 'hold_expired', reservationId: 'r1' });
    expect(seen[0]?.at).toBeGreaterThanOrEqual(before);
  });

  it('never lets a throwing sink break the caller', () => {
    // A booking must not fail because instrumentation did. This is the whole
    // reason track() swallows.
    setAnalyticsSink(() => {
      throw new Error('sink exploded');
    });
    expect(() =>
      track({ name: 'checkout_started', reservationId: 'r1' }),
    ).not.toThrow();
  });

  it('drops events silently until a sink is registered', () => {
    // Default state in production: no endpoint yet, no crash, no console noise.
    expect(() =>
      track({ name: 'payment_succeeded', reservationId: 'r1' }),
    ).not.toThrow();
  });

  it('carries only the fields the event declares', () => {
    const seen = capture();
    track({
      name: 'hold_created',
      providerUsername: 'sara',
      reservationId: 'r1',
      payableNowRial: 2_000_000,
    });
    expect(Object.keys(seen[0]!.props).sort()).toEqual([
      'payableNowRial',
      'providerUsername',
      'reservationId',
    ]);
  });
});
