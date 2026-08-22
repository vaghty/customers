import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
// `defineConfig` comes from vitest/config so the `test` block below type-checks;
// `loadEnv` is not re-exported from there, so it comes straight from vite.
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { manifest } from './src/pwa/manifest.ts';
import { NAVIGATE_FALLBACK_DENYLIST } from './src/pwa/denylist.ts';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // `loadEnv`, not `process.env`. Vite loads .env files into `import.meta.env`
  // for application code and leaves `process.env` untouched, so reading
  // process.env here would miss .env.production entirely on a deploy and fall
  // back to a localhost default — which then gets baked into sw.js as a literal
  // and trips the deploy script's `grep -rq 'localhost:3000' dist/` guard.
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  // Fail the build rather than ship a bundle that white-screens. `src/lib/env.ts`
  // throws at module load if any of these is missing, which takes down every
  // page — and nothing else would catch it: the build succeeds, the deploy
  // script's `grep localhost` guard passes, and the failure only appears in a
  // browser. Checking here turns a production outage into a failed deploy.
  const REQUIRED_ENV = [
    'VITE_API_BASE_URL',
    'VITE_UPLOADS_BASE_URL',
    'VITE_PROVIDERS_BASE_URL',
  ] as const;
  const missing = REQUIRED_ENV.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s) for build: ${missing.join(', ')}`,
    );
  }

  // Resolved at config time and baked into the generated sw.js. It cannot be a
  // closure over import.meta.env: `urlPattern` functions are serialised as
  // source text into the worker, where those bindings do not exist, so the rule
  // would silently never match — images would just quietly stop being cached.
  const uploadsOrigin = new URL(env.VITE_UPLOADS_BASE_URL!).origin;
  const uploadsPattern = new RegExp(
    `^${uploadsOrigin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/uploads/`,
  );

  return {
    plugins: [
      /**
       * Keep the dev galleries out of the PRODUCTION Tailwind scan.
       *
       * `/dev/gallery` and `/dev/system` exist to render the token system —
       * swatches, every surface level, every button variant. Their JS is
       * already dropped from production by a statically-false branch in
       * App.tsx, but Tailwind scans SOURCE FILES rather than the bundle, so
       * ~28 utility classes used nowhere else were still being emitted into
       * the stylesheet every real user downloads (0.19 KB gzip, and growing
       * every time someone enriched the gallery).
       *
       * Injected here rather than written into theme.css because `@source not`
       * is unconditional: in the stylesheet it would also strip those classes
       * in DEVELOPMENT, breaking the very tool the design system is reviewed
       * with. This applies the exclusion only where it pays.
       */
      {
        name: 'vaghty:exclude-dev-gallery-from-css',
        apply: 'build' as const,
        enforce: 'pre' as const,
        transform(code: string, id: string) {
          if (!id.endsWith('src/styles/theme.css')) return null;
          return {
            code: code.replace(
              "@import 'tailwindcss';",
              "@import 'tailwindcss';\n@source not \"../dev\";",
            ),
            map: null,
          };
        },
      },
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
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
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
      // `.tsx` as well as `.ts`: most of this suite is pure-function tests on
      // domain/ and lib/, which is the right default — but a few contracts are
      // only observable once a component is actually rendered. The skip link is
      // the first: whether it is the first focusable node in the document is a
      // fact about the rendered tree, not about any function.
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
      passWithNoTests: true,
    },
  };
});
