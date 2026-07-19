import { describe, expect, it } from 'vitest';
import { isDenied } from '@/pwa/denylist';

/**
 * The highest-value test in the PWA layer.
 *
 * A denylist entry that is too broad does not fail loudly — it makes the service
 * worker refuse to serve the app shell for a route, so that route 404s offline
 * and, in production, falls through to whatever nginx decides. `/{username}` is
 * a catch-all, so almost any prefix added here would swallow real provider
 * pages, and `/payment/*` is reached by a redirect from the payment gateway.
 * Both failures would be discovered by users, not by us.
 */
describe('navigate fallback denylist', () => {
  it('lets every application route fall through to the app shell', () => {
    const appRoutes = [
      '/',
      '/login',
      '/profile',
      '/payment/success',
      '/payment/failure',
      // The catch-all provider route — the core product surface.
      '/reza-barber',
      '/salon-niki',
      // Usernames that begin with a denied prefix's first letters must still
      // resolve; the patterns are anchored to full path segments for this reason.
      '/assetsomething',
      '/iconic-hair',
      '/favicon-studio',
      '/some-unknown-page',
    ];

    for (const route of appRoutes) {
      expect(isDenied(route), `${route} must reach the app shell`).toBe(false);
    }
  });

  it('denies the real files nginx serves directly', () => {
    const staticFiles = [
      '/assets/index-abc123.js',
      '/assets/index-abc123.css',
      '/fonts/Vazirmatn-Bold.woff2',
      '/icons/icon-192.png',
      '/icons/apple-touch-icon-180.png',
      '/sw.js',
      '/workbox-948e45c5.js',
      '/manifest.webmanifest',
      '/favicon.svg',
      '/favicon.ico',
      '/favicon-96.png',
      '/.well-known/assetlinks.json',
    ];

    for (const file of staticFiles) {
      expect(isDenied(file), `${file} must not get the app shell`).toBe(true);
    }
  });
});
