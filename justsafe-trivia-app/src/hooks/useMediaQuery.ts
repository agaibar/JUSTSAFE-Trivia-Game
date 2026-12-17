import { useCallback, useSyncExternalStore } from 'react'

// Whether a CSS media query matches now, kept in step with the window (false where there is
// no window, e.g. in a test without matchMedia).
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : undefined
      list?.addEventListener('change', onChange)
      return () => list?.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false),
    () => false,
  )
}
