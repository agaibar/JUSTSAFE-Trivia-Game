// This device's token for each room it joined (MULTIPLAYER_TECHNICAL_DESIGN.md §14.2,
// C1-8). The token is the device's identity in that room: with it, a reload, a dropped
// connection or opening the link again resumes the same player instead of adding a new
// one. Kept in local storage per room code; forgotten when the device leaves or the room
// ends. Storage can be unavailable (private mode): then nothing is remembered and the
// device simply joins again.

export type RoomTicket = { code: string; token: string; participantId: number }

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>

const PREFIX = 'justsafe.room.'

function defaultStorage(): globalThis.Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function rememberTicket(ticket: RoomTicket, storage: Storage | null = defaultStorage()) {
  try {
    storage?.setItem(PREFIX + ticket.code, JSON.stringify({ token: ticket.token, participantId: ticket.participantId }))
  } catch {
    // Not remembered: fine.
  }
}

export function ticketFor(code: string, storage: Storage | null = defaultStorage()): RoomTicket | null {
  try {
    const raw = storage?.getItem(PREFIX + code)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object') return null
    const { token, participantId } = value as Record<string, unknown>
    return typeof token === 'string' && typeof participantId === 'number' ? { code, token, participantId } : null
  } catch {
    return null
  }
}

export function forgetTicket(code: string, storage: Storage | null = defaultStorage()) {
  try {
    storage?.removeItem(PREFIX + code)
  } catch {
    // Nothing to forget.
  }
}

// Signing out (or deleting the account) forgets every room ticket of this device
// (2026-11-26): they were given to who was signed in, so a room entered again after it is
// joined as who the device is now (a guest), never resumed as the account (the server
// refuses that too).
export function forgetAllTickets(storage: globalThis.Storage | null = defaultStorage()) {
  try {
    if (!storage) return
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
      (key): key is string => key !== null && key.startsWith(PREFIX),
    )
    for (const key of keys) storage.removeItem(key)
  } catch {
    // Nothing to forget.
  }
}
