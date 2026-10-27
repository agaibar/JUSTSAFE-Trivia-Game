// Environment variables the app reads (see .env.example).
interface ImportMetaEnv {
  // The backend API's address; '/api' on the same origin when unset.
  readonly VITE_API_BASE_URL?: string
  // The WebSocket base; the page's own origin + /ws when unset.
  readonly VITE_WS_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
