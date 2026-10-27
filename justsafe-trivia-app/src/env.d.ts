// Environment variables the app reads (see .env.example).
interface ImportMetaEnv {
  // The backend API's address; '/api' on the same origin when unset.
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
