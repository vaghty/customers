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
