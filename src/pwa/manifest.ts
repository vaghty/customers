/**
 * The web app manifest, as typed data.
 *
 * Kept here rather than as a static `public/manifest.webmanifest` so the values
 * that must agree with the rest of the app — `theme_color` against
 * `src/lib/theme.ts`, `dir`/`lang` against `index.html` — can be asserted in a
 * test instead of drifting silently. `vite.config.ts` imports this and
 * vite-plugin-pwa emits the JSON.
 *
 * The providers app has a near-identical file with different colours and names;
 * the realistic failure mode is copy-pasting one over the other, which
 * `manifest.test.ts` is written to catch.
 */

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: 'any' | 'maskable';
}

export interface WebManifest {
  id: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  dir: 'rtl' | 'ltr';
  start_url: string;
  scope: string;
  display: 'standalone' | 'browser' | 'minimal-ui' | 'fullscreen';
  orientation: 'portrait' | 'landscape' | 'any';
  theme_color: string;
  background_color: string;
  icons: ManifestIcon[];
}

/**
 * `theme_color` is the accent, not the chrome colour: Android tints the status
 * bar with it while the app is open, and a near-white page colour there would
 * make the status bar unreadable. The `<meta name="theme-color">` in index.html
 * is a separate, correctly-different value — it tracks the page background.
 *
 * Both values were ported onto the Vaghty Token Standard on 2026-08-21
 * (D3-T09/T11): the accent is now azure-700 `#005385` and the page is
 * `#f6f8fc`. `#005385` rather than the brighter azure-500 because Android
 * picks status-bar text colour from this value, and only the deep step
 * reliably gets white — the same reason azure-500 is banned as light-mode
 * text everywhere else in the system.
 *
 * `background_color` is the splash-screen fill and DOES track the page
 * background, so the splash hands over to the loaded app without a flash.
 */
export const manifest: WebManifest = {
  id: '/',
  name: 'وقتی — رزرو آنلاین نوبت',
  short_name: 'وقتی',
  description:
    'رزرو آنلاین نوبت با تقویم زنده و پرداخت آنلاین — بدون تماس تلفنی و بدون منشی.',
  lang: 'fa',
  dir: 'rtl',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  theme_color: '#005385',
  background_color: '#f6f8fc',
  icons: [
    {
      src: '/icons/icon-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/icons/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/icons/icon-maskable-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'maskable',
    },
    {
      src: '/icons/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};
