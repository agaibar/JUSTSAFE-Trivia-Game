import { useEffect, useState } from 'react'

const TICK_MS = 250

// The current time while there is a deadline (the countdown): read again at once for each
// new deadline, then a few times a second. Without one, it is not refreshed.
export function useNow(deadline: string | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (deadline === null) return
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, TICK_MS)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [deadline])
  return now
}
