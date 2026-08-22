// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { setHead } from '@/lib/head';

function content(selector: string): string | null {
  return document.head.querySelector(selector)?.getAttribute('content') ?? null;
}

beforeEach(() => {
  document.head.innerHTML = '';
  document.title = '';
});

describe('setHead', () => {
  it('sets the title and the tags that mirror it', () => {
    setHead({ title: 'سارا — رزرو نوبت | وقتی' });
    expect(document.title).toBe('سارا — رزرو نوبت | وقتی');
    expect(content('meta[property="og:title"]')).toBe('سارا — رزرو نوبت | وقتی');
    expect(content('meta[name="twitter:title"]')).toBe('سارا — رزرو نوبت | وقتی');
  });

  it('overwrites rather than appending on a second call', () => {
    // A navigation must not leave the previous route's tags behind — two
    // og:title tags is worse than none, because which one a crawler reads is
    // arbitrary.
    setHead({ title: 'اول', description: 'یک' });
    setHead({ title: 'دوم', description: 'دو' });
    expect(document.head.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
    expect(content('meta[property="og:title"]')).toBe('دوم');
    expect(content('meta[name="description"]')).toBe('دو');
  });

  it('takes over a tag that came from index.html', () => {
    document.head.innerHTML =
      '<meta name="description" content="static default">';
    setHead({ title: 'x', description: 'per-route' });
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(content('meta[name="description"]')).toBe('per-route');
  });

  it('asks for a wide card only when there is an image to fill it', () => {
    setHead({ title: 'x', image: 'https://cdn.example/a.jpg' });
    expect(content('meta[name="twitter:card"]')).toBe('summary_large_image');
    expect(content('meta[property="og:image"]')).toBe('https://cdn.example/a.jpg');

    setHead({ title: 'x' });
    expect(content('meta[name="twitter:card"]')).toBe('summary');
  });

  it('keeps exactly one ld+json block across navigations', () => {
    setHead({ title: 'x', jsonLd: { '@type': 'LocalBusiness', name: 'الف' } });
    setHead({ title: 'y', jsonLd: { '@type': 'LocalBusiness', name: 'ب' } });
    const blocks = document.head.querySelectorAll('script[type="application/ld+json"]');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.textContent).toContain('ب');
  });

  it('removes the ld+json block when a route has none', () => {
    setHead({ title: 'x', jsonLd: { '@type': 'LocalBusiness' } });
    setHead({ title: 'y' });
    expect(
      document.head.querySelector('script[type="application/ld+json"]'),
    ).toBeNull();
  });

  it('writes a canonical link and updates it in place', () => {
    setHead({ title: 'x', url: 'https://vaghty.com/sara' });
    setHead({ title: 'y', url: 'https://vaghty.com/ali' });
    const links = document.head.querySelectorAll('link[rel="canonical"]');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('https://vaghty.com/ali');
  });
});
