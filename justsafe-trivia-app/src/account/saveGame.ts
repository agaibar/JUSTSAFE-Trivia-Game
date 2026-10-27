// Saving a finished game for a signed-in player: in the background, never blocking the
// result. One automatic retry after a short pause, then the player is told (and may try
// once more themselves); never an endless loop. The same client id is sent every time, so
// a save that reached the backend but whose answer was lost is stored once.
import { ApiError } from '@/services/apiClient'
import type { FinishedGame } from '@/types/account'

export const RETRY_DELAY_MS = 3000

type SaveDeps = {
  save: (game: FinishedGame) => Promise<unknown>
  wait?: (ms: number) => Promise<void>
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function saveWithOneRetry(
  game: FinishedGame,
  { save, wait = pause }: SaveDeps,
): Promise<'saved' | 'failed'> {
  try {
    await save(game)
    return 'saved'
  } catch (error) {
    // Refused for a reason that will not change (signed out, invalid): no retry.
    if (error instanceof ApiError && error.kind === 'rejected' && error.status !== 429) return 'failed'
  }
  await wait(RETRY_DELAY_MS)
  try {
    await save(game)
    return 'saved'
  } catch {
    return 'failed'
  }
}

// A finished game is saved only to the account that was signed in when it started, and
// only if that account is still the one signed in (a guest who signs in on the result
// screen does not get the game; neither does another account signed in meanwhile).
export const belongsToAccount = (startedBy: string | null, signedInNow: string | null) =>
  startedBy !== null && startedBy === signedInNow

// A random UUID. crypto.randomUUID exists only on secure origins (HTTPS, localhost); a
// test on a phone over the local network falls back to getRandomValues.
export function newClientGameId(
  cryptoApi: Pick<Crypto, 'getRandomValues'> & Partial<Pick<Crypto, 'randomUUID'>> = crypto,
): string {
  if (typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID()
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
