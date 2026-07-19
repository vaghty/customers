import { describe, expect, it } from 'vitest';
import {
  DISMISS_COOLDOWN_MS,
  detectPlatform,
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
    platform: 'android',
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
    for (const path of ['/reza-barber', '/payment/success', '/payment/failure']) {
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

  it('stays quiet where installing is impossible', () => {
    expect(shouldOfferInstall(context({ platform: 'none' }), NOW)).toBe(false);
  });
});

describe('detectPlatform', () => {
  const IOS_SAFARI =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
  const ANDROID_CHROME =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

  it('prefers the native prompt wherever it is offered', () => {
    expect(detectPlatform(ANDROID_CHROME, true)).toBe('android');
  });

  it('falls back to manual instructions on iOS Safari', () => {
    // iOS never fires beforeinstallprompt and exposes no install API at all.
    expect(detectPlatform(IOS_SAFARI, false)).toBe('ios');
  });

  it('stays silent in iOS in-app browsers, which cannot add to home screen', () => {
    for (const app of ['Instagram 300.0', 'FBAV/450.0', 'Telegram-iOS']) {
      expect(detectPlatform(`${IOS_SAFARI} ${app}`, false)).toBe('none');
    }
  });

  it('stays silent in non-Safari iOS browsers, which have no A2HS entry', () => {
    expect(detectPlatform(`${IOS_SAFARI} CriOS/124.0`, false)).toBe('none');
    expect(detectPlatform(`${IOS_SAFARI} FxiOS/125.0`, false)).toBe('none');
  });

  it('stays silent on a desktop browser that never offered a prompt', () => {
    expect(
      detectPlatform(
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
        false,
      ),
    ).toBe('none');
  });
});
