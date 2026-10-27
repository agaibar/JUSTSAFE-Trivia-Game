import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Where the dev and preview servers forward /api: the Django backend (see backend/).
  // Not exposed to the browser. The game never needs it: without a backend, /api calls
  // simply fail and the game is unaffected.
  const backendUrl = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'http://localhost:8000'
  // The Host header is kept: Django then sees the browser's own origin, as behind a
  // reverse proxy, so session cookies and the CSRF origin check work unchanged.
  const proxy = { '/api': { target: backendUrl } }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { proxy },
    preview: { proxy },
  }
})
