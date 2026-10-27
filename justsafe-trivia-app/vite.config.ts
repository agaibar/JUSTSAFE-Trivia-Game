import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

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
    plugins: [react(), tailwindcss()],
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
