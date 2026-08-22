import { describe, expect, it } from 'vitest';
import { assetUrl, UPLOADS_BASE_URL } from '@/lib/env';

/**
 * The regression this guards against shipped silently once already: the
 * storage driver moved from local disk to MinIO, `photo.url` went from
 * `/uploads/x.jpg` to `https://…:9000/vaghty-public/x.jpg`, and the base-URL
 * concatenation quietly produced `http://localhost:3000https://…`. Every
 * provider photo in the app became a broken image, and nothing failed — a
 * broken `<img>` is a 404 and an alt string.
 */
describe('assetUrl', () => {
  it('prefixes a relative path (the local-disk driver)', () => {
    expect(assetUrl('/uploads/a.jpg')).toBe(`${UPLOADS_BASE_URL}/uploads/a.jpg`);
  });

  it('leaves an absolute http URL alone (the MinIO driver)', () => {
    const stored = 'http://localhost:9000/vaghty-public/a/b.jpg';
    expect(assetUrl(stored)).toBe(stored);
  });

  it('leaves an absolute https URL alone (a CDN origin)', () => {
    const stored = 'https://cdn.vaghty.com/a/b.webp';
    expect(assetUrl(stored)).toBe(stored);
  });

  it('leaves a protocol-relative URL alone', () => {
    // Checked by protocol rather than by a leading slash precisely so this
    // case does not get double-prefixed.
    expect(assetUrl('//cdn.vaghty.com/a.webp')).toBe('//cdn.vaghty.com/a.webp');
  });

  it('does not treat a path containing "//" later on as absolute', () => {
    expect(assetUrl('/uploads/weird//name.jpg')).toBe(
      `${UPLOADS_BASE_URL}/uploads/weird//name.jpg`,
    );
  });
});
