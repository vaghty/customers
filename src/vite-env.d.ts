/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_UPLOADS_BASE_URL: string;
  readonly VITE_PROVIDERS_BASE_URL: string;
  /** '1' opts dev builds into a real service worker. See src/pwa/registerPwa.ts. */
  readonly VITE_PWA_DEV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
