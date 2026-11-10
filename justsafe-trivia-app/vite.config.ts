import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA, type VitePWAOptions } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Where the dev and preview servers forward the backend: /api (HTTP) and /ws
  // (WebSockets) go to Django (see backend/). Not exposed to the browser. The single-device
  // game never needs it: without a backend, those calls simply fail and the game is
  // unaffected.
  const backendUrl = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'http://localhost:8000'
  // The Host header is kept: Django then sees the browser's own origin, as behind a
  // reverse proxy, so session cookies, the CSRF origin check and the WebSocket origin check
  // work unchanged — also when phones open the app through the computer's LAN address.
  const proxy = {
    '/api': { target: backendUrl },
    '/ws': { target: backendUrl, ws: true },
  }

  return {
    plugins: [react(), tailwindcss(), VitePWA(pwaOptions)],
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

// The installable app (PWA): a web app manifest and a service worker that keeps the app's
// own files on the device, so the games played on one device (Single Player, One device,
// as a guest) also open and play without a connection. Everything that needs the server
// — /api (accounts, saving games, rooms, profile photos) and /ws (rooms) — always goes to
// the network and is never cached. Only in builds (`npm run build`, `npm run preview`):
// the dev server has no service worker. Limits: 01_PROJECT_DECISIONS/TECHNICAL_PREPARATION_2026-11.md.
const pwaOptions: Partial<VitePWAOptions> = {
  // A new version waits until the player chooses to update (src/pwa/): a game in progress
  // is never reloaded. The app registers the worker itself (usePwaUpdate).
  registerType: 'prompt',
  injectRegister: false,
  // The icons are already in the precache (globPatterns): not listed twice.
  includeManifestIcons: false,
  manifest: {
    id: '/',
    name: 'JUSTSAFE Trivia',
    short_name: 'JUSTSAFE',
    description: 'A climate resilience game: answer climate questions, learn how to stay safe, and build your Resilience Kit.',
    lang: 'en',
    start_url: '/',
    scope: '/',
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
}
