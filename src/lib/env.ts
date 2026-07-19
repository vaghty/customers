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
