// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  captureReferral,
  clearReferral,
  referralTokenFor,
} from '@/features/booking/referral';

describe('referral', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('captures ?ref= and returns it for the same provider', () => {
    expect(captureReferral('salon-a', '?ref=tok-1')).toBe('tok-1');
    expect(referralTokenFor('salon-a')).toBe('tok-1');
  });

  /**
   * The server rejects a token presented for a provider that did not issue
   * it, so sending one is pure noise on the request. More to the point, a
   * client who follows one salon's link and then browses to another has not
   * been brought to the second salon by anybody.
   */
  it('does not offer the token to a different provider', () => {
    captureReferral('salon-a', '?ref=tok-1');
    expect(referralTokenFor('salon-b')).toBeNull();
  });

  it('survives a reload, which is the whole reason it is not in memory', () => {
    captureReferral('salon-a', '?ref=tok-1');
    // A fresh module read of the same tab's storage — what a reload does.
    expect(sessionStorage.getItem('vaghty.ref')).toContain('tok-1');
    expect(referralTokenFor('salon-a')).toBe('tok-1');
  });

  it('returns null when the page carried no ref', () => {
    expect(captureReferral('salon-a', '?utm_source=instagram')).toBeNull();
    expect(referralTokenFor('salon-a')).toBeNull();
  });

  it('leaves an earlier capture alone when a later visit has no ref', () => {
    captureReferral('salon-a', '?ref=tok-1');
    captureReferral('salon-a', '');
    expect(referralTokenFor('salon-a')).toBe('tok-1');
  });

  it('replaces the token when a newer link is followed', () => {
    captureReferral('salon-a', '?ref=tok-1');
    captureReferral('salon-b', '?ref=tok-2');
    expect(referralTokenFor('salon-a')).toBeNull();
    expect(referralTokenFor('salon-b')).toBe('tok-2');
  });

  it('clears after a booking, so a second booking is not attributed too', () => {
    captureReferral('salon-a', '?ref=tok-1');
    clearReferral();
    expect(referralTokenFor('salon-a')).toBeNull();
  });

  it('ignores a hand-edited or corrupt stored value', () => {
    sessionStorage.setItem('vaghty.ref', '{not json');
    expect(referralTokenFor('salon-a')).toBeNull();
    sessionStorage.setItem('vaghty.ref', JSON.stringify({ token: 42 }));
    expect(referralTokenFor('salon-a')).toBeNull();
  });

  /**
   * Private mode and "block site data" both make sessionStorage throw on
   * access rather than return null. A referral is an optimisation on the
   * provider's invoice — never a precondition for booking — so a throw here
   * must not reach the booking path.
   */
  it('never throws when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(() => captureReferral('salon-a', '?ref=tok-1')).not.toThrow();
    expect(() => referralTokenFor('salon-a')).not.toThrow();
    expect(() => clearReferral()).not.toThrow();
    expect(referralTokenFor('salon-a')).toBeNull();
  });
});
