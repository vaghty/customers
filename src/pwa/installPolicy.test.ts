import { describe, expect, it } from 'vitest';
import {
  DISMISS_COOLDOWN_MS,
  shouldOfferInstall,
  type InstallContext,
} from '@/pwa/installPolicy';

const NOW = 1_800_000_000_000;

function context(overrides: Partial<InstallContext> = {}): InstallContext {
  return {
    path: '/',
    sessionCount: 3,
    dismissedAt: null,
    standalone: false,
    platform: 'android-chrome',
    hasBooked: false,
    ...overrides,
  };
}

describe('shouldOfferInstall', () => {
  it('offers to a returning visitor on an allowed page', () => {
    expect(shouldOfferInstall(context(), NOW)).toBe(true);
    expect(shouldOfferInstall(context({ path: '/profile' }), NOW)).toBe(true);
  });

  it('never interrupts the booking funnel', () => {
    // The core product surface. A banner here competes with the timetable the
    // user came for, and `/{username}` is a catch-all so this is the case an
    // allowlist exists to protect.
    for (const path of [
      '/reza-barber',
      '/payment/success',
      '/payment/failure',
    ]) {
      expect(shouldOfferInstall(context({ path }), NOW)).toBe(false);
    }
  });

  it('stays quiet on a first visit', () => {
    expect(shouldOfferInstall(context({ sessionCount: 1 }), NOW)).toBe(false);
  });

  it('offers on a first visit once the user has actually booked', () => {
    // Someone who has paid has demonstrated the app is useful to them, which
    // outranks the visit count.
    expect(
      shouldOfferInstall(context({ sessionCount: 1, hasBooked: true }), NOW),
    ).toBe(true);
  });

  it('respects a dismissal for 30 days, then asks again', () => {
    const justDismissed = context({ dismissedAt: NOW - 1000 });
    expect(shouldOfferInstall(justDismissed, NOW)).toBe(false);

    const nearlyExpired = context({
      dismissedAt: NOW - DISMISS_COOLDOWN_MS + 1000,
    });
    expect(shouldOfferInstall(nearlyExpired, NOW)).toBe(false);

    const expired = context({ dismissedAt: NOW - DISMISS_COOLDOWN_MS - 1000 });
    expect(shouldOfferInstall(expired, NOW)).toBe(true);
  });

  it('never asks inside an already-installed app', () => {
    expect(shouldOfferInstall(context({ standalone: true }), NOW)).toBe(false);
  });

  it('stays quiet where installing needs a different browser first', () => {
    // Instagram's in-app browser, where most of this product's traffic lands.
    // The guide still explains the Safari route if the user opens it manually.
    expect(shouldOfferInstall(context({ platform: 'ios-other' }), NOW)).toBe(
      false,
    );
    expect(
      shouldOfferInstall(context({ platform: 'android-other' }), NOW),
    ).toBe(false);
  });

  it('does not interrupt on desktop — this is a mobile-first product', () => {
    expect(shouldOfferInstall(context({ platform: 'desktop' }), NOW)).toBe(
      false,
    );
  });
});
