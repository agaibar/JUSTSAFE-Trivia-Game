import { useEffect, useState } from 'react'
import { getStatistics } from '@/services/accountApi'
import type { Statistics } from '@/types/account'

export type AccountStatisticsState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; statistics: Statistics }

// The signed-in account's statistics from the backend (every device the account played
// on), fetched when the caller mounts or `enabled` turns on. Used by the Profile and the
// Home player panel. Disabled (no account): stays 'unavailable' and asks for nothing.
export function useAccountStatistics(enabled = true): AccountStatisticsState {
  // The answer, once it arrives; until then (or with nothing asked), derived below.
  const [answer, setAnswer] = useState<AccountStatisticsState | null>(null)

  useEffect(() => {
    if (!enabled) return
    let current = true
    getStatistics()
      .then((statistics) => current && setAnswer({ status: 'ready', statistics }))
      .catch(() => current && setAnswer({ status: 'unavailable' }))
    return () => {
      current = false
      // Signed out, or another account: its answer is not kept for the next one.
      setAnswer(null)
    }
  }, [enabled])

  if (!enabled) return { status: 'unavailable' }
  return answer ?? { status: 'loading' }
}
