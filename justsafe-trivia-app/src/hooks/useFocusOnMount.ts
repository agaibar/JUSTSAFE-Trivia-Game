import { useEffect, useRef } from 'react'

// Moves focus to the element when a view appears, so keyboard and screen reader
// users are not left on a button that no longer exists. The target needs tabIndex={-1}.
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return ref
}
