import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { manifest } from './src/pwa/manifest.ts';
import { NAVIGATE_FALLBACK_DENYLIST } from './src/pwa/denylist.ts';

// The uploads origin has to be resolved here, at config time, and baked into the
// generated sw.js as a literal. A `urlPattern` closure that reads import.meta.env
// would be serialised as source text into the worker, where those bindings do not
// exist — the rule would silently never match.
const uploadsOrigin = new URL(
  process.env.VITE_UPLOADS_BASE_URL ?? 'http://localhost:3000',
).origin;
const uploadsPattern = new RegExp(
  `^${uploadsOrigin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/uploads/`,
);

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Registration is ours (src/pwa/registerPwa.ts). The plugin's own injected
      // script only knows how to auto-update, which is exactly wrong for a
      // booking flow, and it registers eagerly during the provider page's load.
      injectRegister: null,
      registerType: 'prompt',
      strategies: 'generateSW',
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      manifest,
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
        'favicon-96.png',
        'icons/*.png',
        'fonts/*.woff2',
      ],
      workbox: {
        globPatterns: [
          '**/*.{js,css,html}',
          'favicon.{svg,ico}',
          'favicon-96.png',
          'fonts/*.woff2',
          'icons/*.png',
        ],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: NAVIGATE_FALLBACK_DENYLIST,
        cleanupOutdatedCaches: true,
        // Both false, deliberately. registerType 'prompt' only means anything if
        // the new worker waits: a tab that swaps its own JS mid-booking or
        // mid-payment is the failure this whole design exists to avoid.
        skipWaiting: false,
        clientsClaim: false,
        runtimeCaching: [
          {
            // Provider gallery photos. Public by URL, no PII, and nginx already
            // serves them with `expires 30d`, so a disk cache changes nothing
            // about their lifetime — it just removes the round-trip on the one
            // route where image weight actually hurts.
            urlPattern: uploadsPattern,
            handler: 'CacheFirst',
            options: {
              cacheName: 'vaghty-uploads-v1',
              expiration: { maxEntries: 80, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Everything else cross-origin is the API, and none of it may be
            // cached or replayed. Availability is polled every 20s; a stale
            // "free" slot means a client pays for an appointment that is already
            // taken. And any retry/replay plugin here would re-send a refresh
            // token, which the backend treats as reuse and answers by revoking
            // the entire token family.
            //
            // This rule is last on purpose — Workbox matches in registration
            // order, so the uploads rule above wins first — and it is a
            // deliberate catch-all so that a caching rule cannot be added for
            // the API later without someone consciously stepping around it.
            urlPattern: ({ sameOrigin }) => !sameOrigin,
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: {
        // Off unless asked for. clients and providers share the `localhost`
        // hostname in dev and service worker scope ignores the port, so two
        // registered workers fight over one origin — the same collision already
        // documented for localStorage keys. See src/pwa/registerPwa.ts.
        enabled: process.env.VITE_PWA_DEV === '1',
        type: 'module',
        navigateFallback: 'index.html',
        suppressWarnings: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Lets the dev server answer to `clients.localhost`, which is what makes a
    // real service worker testable without colliding with the providers app.
    host: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
});
