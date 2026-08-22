import { describe, expect, it } from 'vitest';
import { manifest } from '@/pwa/manifest';

/**
 * Guards the values that have to agree with something outside this file, and the
 * ones a browser silently ignores when wrong. The realistic failure here is a
 * copy-paste between this app and providers — same shape, different palette and
 * names — which produces an installed app wearing the other product's identity.
 */
describe('web app manifest', () => {
  it('declares the app as Persian and RTL, matching index.html', () => {
    expect(manifest.lang).toBe('fa');
    expect(manifest.dir).toBe('rtl');
  });

  it('is installable as a standalone app rooted at the origin', () => {
    expect(manifest.display).toBe('standalone');
    // A start_url outside scope makes the manifest silently non-installable.
    expect(manifest.start_url).toBe(manifest.scope);
    expect(manifest.scope).toBe('/');
  });

  it('carries the clients palette, not the providers one', () => {
    // Accent, so Android's status bar tint is readable — deliberately not the
    // near-white page background used by <meta name="theme-color">.
    expect(manifest.theme_color).toBe('#005385');
    // Splash fill, which does track the page background so the handover to the
    // loaded app has no flash.
    expect(manifest.background_color).toBe('#f6f8fc');
    expect(manifest.short_name).toBe('وقتی');
  });

  it('ships a maskable pair at both sizes', () => {
    const maskable = manifest.icons.filter(
      (icon) => icon.purpose === 'maskable',
    );
    // Android crops a non-maskable icon into a circle, clipping the mark.
    // Without both sizes it falls back to that crop on some launchers.
    expect(maskable.map((icon) => icon.sizes).sort()).toEqual([
      '192x192',
      '512x512',
    ]);
  });

  it('ships a plain pair at both sizes', () => {
    const plain = manifest.icons.filter((icon) => icon.purpose === 'any');
    expect(plain.map((icon) => icon.sizes).sort()).toEqual([
      '192x192',
      '512x512',
    ]);
  });

  it('points every icon at a real public path', () => {
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('/icons/')).toBe(true);
      expect(icon.type).toBe('image/png');
    }
  });
});
