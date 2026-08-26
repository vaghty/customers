function required(key: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const API_BASE_URL = required(
  'VITE_API_BASE_URL',
  import.meta.env.VITE_API_BASE_URL,
);

export const UPLOADS_BASE_URL = required(
  'VITE_UPLOADS_BASE_URL',
  import.meta.env.VITE_UPLOADS_BASE_URL,
);

/**
 * The provider dashboard, a separate origin (`providers.vaghty.com`). Only the
 * landing page's business section links to it — this app never calls it.
 */
export const PROVIDERS_BASE_URL = required(
  'VITE_PROVIDERS_BASE_URL',
  import.meta.env.VITE_PROVIDERS_BASE_URL,
);

/**
 * Resolves a stored asset path to a URL the browser can fetch.
 *
 * ── WHY THIS IS NOT JUST STRING CONCATENATION ─────────────────────────────
 *
 * It used to be. `UPLOADS_BASE_URL + photo.url` was correct while the storage
 * driver was `local`, which returned relative paths like `/uploads/abc.jpg`.
 *
 * The Day-3 flip to MinIO changed that: `MinioStorage.save` returns an
 * **absolute** URL on the object-store origin, so the concatenation produced
 * `http://localhost:3000http://localhost:9000/vaghty-public/…` and every
 * provider photo in both apps rendered as a broken image. Nothing failed
 * loudly — a broken `<img>` is a silent 404 and an alt string.
 *
 * Handling both shapes here rather than at eleven call sites also means the
 * eventual move to a CDN hostname, or to presigned URLs for private objects,
 * is one edit. The check is deliberately protocol-based rather than a
 * `startsWith('/')` test, so a protocol-relative `//cdn.example/…` is left
 * alone too.
 */
export function assetUrl(storedUrl: string): string {
  if (/^(https?:)?\/\//i.test(storedUrl)) return storedUrl;
  return `${UPLOADS_BASE_URL}${storedUrl}`;
}

/**
 * Whether the discovery home's un-backed rails read from local fixtures.
 *
 * Three of the home page's sections have no endpoint yet — the featured
 * collection, the cross-provider work-sample showcase, and the per-category
 * provider counts. `docs/redesign/00-plan.md` §4 names the three endpoints
 * that will replace them. Until those ship, `src/api/home.ts` serves fixtures
 * for exactly those three and calls the REAL `/public/search` and
 * `/public/verticals` for everything else — the live rails were already
 * built and mocking them would be throwing away working code.
 *
 * Defaults to ON, because with it off those three rails self-hide and the
 * page silently loses a third of itself on a machine with no `.env` entry.
 * Flip it to `false` as each endpoint lands; when the last one does, delete
 * this flag and `src/api/home.mock.ts` together — Rollup drops the fixtures
 * from the bundle the moment nothing imports them.
 */
export const USE_MOCK_HOME =
  import.meta.env.VITE_USE_MOCK_HOME !== 'false';
