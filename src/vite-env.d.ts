/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the River Levels API, ending in `/api/v1/`. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
