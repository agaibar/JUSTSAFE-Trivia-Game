import { useSyncExternalStore } from 'react'

// Whether this page is seen: false in a background tab, with the app switched or the screen
// locked. The local question timer pauses meanwhile.
function subscribe(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

const isVisible = () => document.visibilityState !== 'hidden'

export function usePageVisible(): boolean {
  return useSyncExternalStore(subscribe, isVisible, () => true)
}
