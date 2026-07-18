import { describe, expect, it } from 'vitest';
import { chromeForPath } from '@/components/layout/chrome';

describe('chromeForPath', () => {
  it('gives the marketing and account pages the full site chrome', () => {
    for (const path of ['/', '/profile']) {
      expect(chromeForPath(path)).toEqual({
        header: 'full',
        footer: true,
        bottomNav: true,
        share: false,
      });
    }
  });

  it('keeps login and the payment legs focused', () => {
    for (const path of ['/login', '/payment/success', '/payment/failure']) {
      expect(chromeForPath(path)).toEqual({
        header: 'minimal',
        footer: false,
        bottomNav: false,
        share: false,
      });
    }
  });

  it('treats an unknown single-segment path as a provider page', () => {
    expect(chromeForPath('/ali-barber')).toEqual({
      header: 'minimal',
      footer: false,
      bottomNav: false,
      share: true,
    });
  });

  it('never puts a bottom nav on the provider page, where ReserveBar owns the bottom edge', () => {
    expect(chromeForPath('/ali-barber').bottomNav).toBe(false);
  });

  it('ignores a trailing slash', () => {
    expect(chromeForPath('/profile/')).toEqual(chromeForPath('/profile'));
    expect(chromeForPath('/ali-barber/')).toEqual(chromeForPath('/ali-barber'));
  });

  it('does not offer sharing on deep unknown paths (404s)', () => {
    expect(chromeForPath('/a/b/c').share).toBe(false);
    expect(chromeForPath('/dev/gallery').share).toBe(false);
  });
});
