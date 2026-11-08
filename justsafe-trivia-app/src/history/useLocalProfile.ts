import { useEffect, useSyncExternalStore } from 'react'
import type { FinishedSession } from '@/account/useGameSaving'
import { newClientGameId } from '@/account/saveGame'
import { quizRecord, roomRecord, triviaRecord } from '@/history/gameRecord'
import { accountProfileKey, localProfile, type LocalProfile, type LocalProfileStore } from '@/history/localProfile'
import type { GameRecord } from '@/types/gameRecord'
import type { Category } from '@/types/question'
import type { RoomSnapshot } from '@/types/room'

// The device's profile (nickname, totals, recent games), kept up to date.
export function useLocalProfile(store: LocalProfileStore = localProfile): LocalProfile {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}

// The profile follows who is signed in on this device: the account's own local games
// while signed in (its email identifies it, as for saving games), the guest's otherwise.
export function useProfileOwner(accountEmail: string | null, store: LocalProfileStore = localProfile) {
  useEffect(() => {
    store.setOwner(accountEmail === null ? null : accountProfileKey(accountEmail))
  }, [accountEmail, store])
}

// One record per finished session (its id and date chosen once), whoever asks for it.
const records = new WeakMap<object, GameRecord>()

export function recordOf(finished: FinishedSession): GameRecord {
  const known = records.get(finished.session)
  if (known) return known
  const { bank, categories } = finished.content
  const meta = { id: newClientGameId(), finishedAt: new Date().toISOString() }
  const record =
    finished.kind === 'trivia'
      ? triviaRecord(finished.session, bank, categories, meta)
      : quizRecord(finished.session, bank, categories, meta)
  records.set(finished.session, record)
  return record
}

// Records each finished game on this device, once, for everyone: no account needed.
// Abandoned games are not recorded. Returns the finished game's record, the same one that
// is stored, so the result screen reviews exactly what the Profile will show later.
export function useGameRecording(
  finished: FinishedSession | null,
  store: LocalProfileStore = localProfile,
): GameRecord | null {
  const record = finished ? recordOf(finished) : null

  // The store ignores a game it already has (same id).
  useEffect(() => {
    if (record) store.recordGame(record)
  }, [record, store])

  return record
}

// A finished game on several devices, recorded by each device that played in it (not by
// the facilitator's). Its id comes from the room, so a reload never records it twice.
export function useRoomRecording(
  room: RoomSnapshot,
  you: number,
  categories: Category[] | null,
  store: LocalProfileStore = localProfile,
) {
  const over = room.game?.phase === 'completed'
  useEffect(() => {
    if (!over || !categories) return
    const record = roomRecord(room, you, categories, new Date().toISOString())
    if (record) store.recordGame(record)
  }, [over, room, you, categories, store])
}
