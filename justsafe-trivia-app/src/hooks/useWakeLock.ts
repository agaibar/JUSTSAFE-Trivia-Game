// Keeps the screen on while a game is being played (phones and tablets would otherwise dim
// and lock it when nobody touches it, e.g. while listening or waiting for another player).
// Only during play: never on Home, Profile, the set-ups, the lobby or the results.
//
// Screen Wake Lock API: Chrome, Edge, Samsung Internet, Safari 16.4+, Firefox 126+. It only
// exists on secure pages (HTTPS, or localhost): on the plain-HTTP local-network setup
// (http://192.168.x.x) the browser does not offer it. Unsupported, refused or released by
// the browser (battery saver, tab hidden): the game simply goes on; the lock is requested
// again whenever the page is seen again.
import { useEffect } from 'react'

type WakeLockSentinelLike = { released: boolean; release: () => Promise<void> }
type WakeLockLike = { request: (type: 'screen') => Promise<WakeLockSentinelLike> }

export type WakeLockHost = {
  wakeLock?: WakeLockLike
  document: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>
}

const browserHost = (): WakeLockHost | null =>
  typeof navigator === 'undefined' || typeof document === 'undefined'
    ? null
    : { wakeLock: (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock, document }

// The lock for as long as the returned function is not called. Without React (the hook
// uses it; tests drive it).
export function holdScreenAwake(host: WakeLockHost): () => void {
  const api = host.wakeLock
  if (!api) return () => {}
  let sentinel: WakeLockSentinelLike | null = null
  let stopped = false

  const request = async () => {
    if (stopped || host.document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
    try {
      const next = await api.request('screen')
      if (stopped) void next.release().catch(() => {})
      else sentinel = next
    } catch {
      // Refused (e.g. battery saver) or not allowed here: nothing to do.
    }
  }
  // The browser releases the lock when the page is hidden: ask again when it is back.
  const onVisibility = () => void request()

  host.document.addEventListener('visibilitychange', onVisibility)
  void request()
  return () => {
    stopped = true
    host.document.removeEventListener('visibilitychange', onVisibility)
    if (sentinel && !sentinel.released) void sentinel.release().catch(() => {})
    sentinel = null
  }
}

export function useWakeLock(active: boolean) {
  useEffect(() => {
    const host = browserHost()
    if (!active || !host) return
    return holdScreenAwake(host)
  }, [active])
}
