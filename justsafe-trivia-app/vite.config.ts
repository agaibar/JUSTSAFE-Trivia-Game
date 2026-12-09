import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA, type VitePWAOptions } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Where the dev and preview servers forward the backend: /api (HTTP) and /ws
  // (WebSockets) go to Django (see backend/). Not exposed to the browser. The single-device
  // game never needs it: without a backend, those calls simply fail and the game is
  // unaffected.
  const backendUrl = env.BACKEND_URL || 'http://localhost:8000'
  // The app's public path: '/' by default; a deployment under a prefix builds with
  // BASE_PATH (e.g. /justsafe/ on development.ibercivis.es). The web app manifest and the
  // service worker follow it.
  const base = slashed(env.BASE_PATH || '/')
  // The addresses the browser uses for the backend (VITE_API_BASE_URL, VITE_WS_BASE_URL;
  // default /api and /ws). When they are paths, the dev and preview servers forward them
  // to Django's /api and /ws — as the deployment's reverse proxy does with /justsafe-api —
  // so a build for a deployment under a prefix can be tried locally. The WebSocket path
  // comes first: it may lie under the API's (/justsafe-api/ws).
  // The Host header is kept: Django then sees the browser's own origin, as behind a
  // reverse proxy, so session cookies, the CSRF origin check and the WebSocket origin check
  // work unchanged — also when phones open the app through the computer's LAN address.
  const apiPath = pathOf(env.VITE_API_BASE_URL) ?? '/api'
  const wsPath = pathOf(env.VITE_WS_BASE_URL) ?? '/ws'
  const proxy = {
    [wsPath]: { target: backendUrl, ws: true, rewrite: replacePrefix(wsPath, '/ws') },
    [apiPath]: { target: backendUrl, rewrite: replacePrefix(apiPath, '/api') },
  }

  return {
    base,
    plugins: [react(), tailwindcss(), VitePWA(pwaOptions(base))],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // 5199: the port the account email links use. Only this computer by default;
    // `npm run dev:lan` also listens on the local network (phones on the same Wi-Fi).
    server: { port: 5199, strictPort: true, proxy },
    preview: { proxy },
  }
})

// "/justsafe" → "/justsafe/" (Vite's base starts and ends with a slash).
const slashed = (path: string) => `/${path.trim().replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/')

// A configured backend address that is a path on the app's own origin, without its final
// slash; undefined for a full address (another origin: nothing to forward) or none.
const pathOf = (value: string | undefined) => {
  const trimmed = value?.trim().replace(/\/+$/, '')
  return trimmed?.startsWith('/') ? trimmed : undefined
}

// Forwards "<prefix>/…" to Django's "<target>/…" (nothing to change when they are equal).
const replacePrefix = (prefix: string, target: string) =>
  prefix === target ? undefined : (path: string) => target + path.slice(prefix.length)

// The installable app (PWA): a web app manifest and a service worker that keeps the app's
// own files on the device, so the games played on one device (Single Player, One device,
// as a guest) also open and play without a connection. Everything that needs the server
// — /api (accounts, saving games, rooms, profile photos) and /ws (rooms) — always goes to
// the network and is never cached. Only in builds (`npm run build`, `npm run preview`):
// the dev server has no service worker. Limits: 01_PROJECT_DECISIONS/TECHNICAL_PREPARATION_2026-11.md.
// `base`: the app's public path (BASE_PATH), which is also the manifest's id, start and scope.
const pwaOptions = (base: string): Partial<VitePWAOptions> => ({
  // A new version waits until the player chooses to update (src/pwa/): a game in progress
  // is never reloaded. The app registers the worker itself (usePwaUpdate).
  registerType: 'prompt',
  injectRegister: false,
  // The icons are already in the precache (globPatterns): not listed twice.
  includeManifestIcons: false,
  manifest: {
    id: base,
    name: 'JUSTSAFE Trivia',
    short_name: 'JUSTSAFE',
    description: 'A climate resilience game: answer climate questions, learn how to stay safe, and build your Resilience Kit.',
    lang: 'en',
    start_url: base,
    scope: base,
    display: 'standalone',
    // The header's white and the paper ground of the pages (src/index.css).
    theme_color: '#FFFFFF',
    background_color: '#F7F3EB',
    // PROVISIONAL icons, from the JUSTSAFE logo (scripts/generate-pwa-icons.mjs).
    icons: [
      { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
      { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // The whole app shell, lazy parts included (the 3D die, the Privacy Notice page) and
    // the question bank, which is bundled with the app.
    globPatterns: ['**/*.{js,css,html,woff2,svg,png,jpg,ico}'],
    // Any address of the app opens it offline (e.g. /privacy); never the server's own.
    navigateFallback: 'index.html',
    navigateFallbackDenylist: [/^\/api\//, /^\/ws\//],
    // The previous version's files are removed once the new one is active.
    cleanupOutdatedCaches: true,
  },
})
