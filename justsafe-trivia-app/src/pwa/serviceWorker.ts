// The service worker (production builds only; vite.config.ts): registered once at
// start-up, and how a new version reaches this device. A new version is downloaded in the
// background and then waits; it is applied only when the player presses Update (the app
// shows that offer outside games only: UpdateNotice), so a game is never reloaded under
// anyone. The check for a new version runs when the app comes back to the screen and
// every hour, so an app left open for days (a tablet in a classroom) still learns of it.

// What the app needs from workbox-window's Workbox (injected in tests).
export type WorkerHost = {
  register: () => Promise<unknown>
  update: () => Promise<unknown>
  messageSkipWaiting: () => void
  addEventListener: (type: 'waiting' | 'controlling', listener: () => void) => void
}

const CHECK_EVERY_MS = 60 * 60 * 1000

type Listener = () => void

export function createUpdateStore() {
  let updateReady = false
  // Set by start(): the waiting version takes over, then the page reloads with it.
  let applyUpdate: (() => void) | null = null
  const listeners = new Set<Listener>()
  const setReady = (ready: boolean) => {
    updateReady = ready
    listeners.forEach((l) => l())
  }

  return {
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: () => updateReady,

    // `reload` runs once the new version has taken over (after Update).
    start(worker: WorkerHost, reload: () => void, page: Pick<Document, 'addEventListener' | 'visibilityState'> = document) {
      worker.addEventListener('waiting', () => setReady(true))
      let updating = false
      worker.addEventListener('controlling', () => {
        if (updating) reload()
      })
      const check = () => void worker.update().catch(() => {})
      page.addEventListener('visibilitychange', () => {
        if (page.visibilityState === 'visible') check()
      })
      setInterval(check, CHECK_EVERY_MS)
      applyUpdate = () => {
        updating = true
        worker.messageSkipWaiting()
      }
      return worker.register().catch(() => {
        // No service worker (unsupported, blocked, not a secure page): the app works as a
        // plain web page.
      })
    },

    applyUpdate: () => applyUpdate?.(),
  }
}

export const updateStore = createUpdateStore()

// Called by main.tsx. Not in development (no service worker there), nor in browsers
// without service workers.
export async function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  const { Workbox } = await import('workbox-window')
  const worker = new Workbox('/sw.js', { scope: '/' })
  await updateStore.start(worker, () => window.location.reload())
}
