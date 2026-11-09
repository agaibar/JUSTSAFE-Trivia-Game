// The profile on this device: a nickname, simple totals, and the last few finished games
// (with their questions, for the results) — the guest's, and separately each signed-in
// account's (ProfileOwner). Kept in local storage only: it survives a reload, never
// leaves the device, and can be cleared.
//
// One store, read through subscribe/getSnapshot (useSyncExternalStore), so a later
// account-backed history can replace it without changing the screens.
import { NAME_MAX_LENGTH } from '@/components/quiz/playerNames'
import { EMPTY_STATISTICS, withGame } from '@/history/gameRecord'
import type { StatBreakdown, Statistics } from '@/types/account'
import { GAME_RECORD_VERSION, type GameRecord } from '@/types/gameRecord'

// Only the most recent games are kept, newest first.
export const MAX_RECORDED_GAMES = 10

export interface LocalProfile {
  // '' when not set.
  nickname: string
  // Every game finished on this device since the profile was last cleared (not only the
  // games kept).
  statistics: Statistics
  games: GameRecord[]
}

export const EMPTY_PROFILE: LocalProfile = { nickname: '', statistics: EMPTY_STATISTICS, games: [] }

const STORAGE_KEY = 'justsafe.profile'
const STORAGE_VERSION = 1

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function deviceStorage(): StorageLike | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined // Access can throw (privacy mode, blocked site data).
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0

function parseStatistics(value: unknown): Statistics {
  if (!isObject(value) || !isObject(value.trivia) || !isObject(value.quiz)) return EMPTY_STATISTICS
  const { trivia, quiz } = value
  const counts = [
    trivia.gamesPlayed,
    trivia.gamesWon,
    trivia.questionsAnswered,
    trivia.correctAnswers,
    quiz.gamesPlayed,
    quiz.questionsAnswered,
    quiz.correctAnswers,
  ]
  if (!counts.every(isCount)) return EMPTY_STATISTICS
  return {
    trivia: { ...(trivia as unknown as Statistics['trivia']), ...parseBreakdown(trivia) },
    quiz: { ...(quiz as unknown as Statistics['quiz']), ...parseBreakdown(quiz) },
  }
}

// Each breakdown kept only if it is well formed (stored before it existed: absent).
function parseBreakdown(value: Record<string, unknown>): StatBreakdown {
  const isCounts = (v: unknown): v is Record<string, number> => isObject(v) && Object.values(v).every(isCount)
  const modes = value.gamesByMode
  return {
    gamesByMode:
      isObject(modes) && [modes.single, modes.oneDevice, modes.multiDevice].every(isCount)
        ? (modes as unknown as StatBreakdown['gamesByMode'])
        : undefined,
    answeredByCategory: isCounts(value.answeredByCategory) ? value.answeredByCategory : undefined,
    correctByCategory: isCounts(value.correctByCategory) ? value.correctByCategory : undefined,
  }
}

// A light check of a stored game: enough that the screens can read it. A game that does
// not pass is dropped on its own; the others are kept.
function isGameRecord(value: unknown): value is GameRecord {
  if (!isObject(value) || value.version !== GAME_RECORD_VERSION) return false
  const { id, finishedAt, gameType, players, holderId, categories, questions } = value
  return (
    typeof id === 'string' &&
    typeof finishedAt === 'string' &&
    !Number.isNaN(Date.parse(finishedAt)) &&
    (gameType === 'trivia' || gameType === 'quiz') &&
    (typeof holderId === 'string' || holderId === null) &&
    Array.isArray(players) &&
    Array.isArray(categories) &&
    Array.isArray(questions) &&
    questions.every(
      (q) =>
        isObject(q) &&
        typeof q.prompt === 'string' &&
        typeof q.categoryId === 'string' &&
        typeof q.playerId === 'string' &&
        typeof q.isCorrect === 'boolean' &&
        Array.isArray(q.options),
    )
  )
}

export function parseProfile(raw: string | null): LocalProfile {
  if (!raw) return EMPTY_PROFILE
  try {
    const stored: unknown = JSON.parse(raw)
    if (!isObject(stored) || stored.version !== STORAGE_VERSION) return EMPTY_PROFILE
    const games = Array.isArray(stored.games) ? stored.games.filter(isGameRecord) : []
    return {
      nickname: typeof stored.nickname === 'string' ? stored.nickname.slice(0, NAME_MAX_LENGTH) : '',
      statistics: parseStatistics(stored.statistics),
      games: games.slice(0, MAX_RECORDED_GAMES),
    }
  } catch {
    return EMPTY_PROFILE
  }
}

// The profile after a finished game: newest first, at most MAX_RECORDED_GAMES, a game
// recorded once (by id), totals updated.
export function withRecordedGame(profile: LocalProfile, record: GameRecord): LocalProfile {
  if (profile.games.some((g) => g.id === record.id)) return profile
  return {
    ...profile,
    statistics: withGame(profile.statistics, record),
    games: [record, ...profile.games].slice(0, MAX_RECORDED_GAMES),
  }
}

// Whose profile the store holds on this browser: the guest's (null), or a signed-in
// account's (accountProfileKey). Each has its own entry, never mixed: signing in shows
// that account's games on this device, signing out shows the guest's again. No copy
// or migration between them (account-backed history comes later).
export type ProfileOwner = string | null

// The account's entry name: a short hash of its email (the account's identifier in the
// frontend), so the address itself is not written into the storage keys. Not a secret:
// only a stable, distinct name per account.
export function accountProfileKey(email: string): string {
  let hash = 0x811c9dc5
  for (const char of email.trim().toLowerCase()) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36)
}

const storageKey = (owner: ProfileOwner) => (owner === null ? STORAGE_KEY : `${STORAGE_KEY}.account.${owner}`)

export type LocalProfileStore = {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => LocalProfile
  // Switches to the guest's (null) or an account's profile.
  setOwner: (owner: ProfileOwner) => void
  recordGame: (record: GameRecord) => void
  setNickname: (nickname: string) => void
  // Forgets the games and the totals; the nickname stays.
  clearGames: () => void
}

export function createLocalProfileStore(storage: StorageLike | undefined = deviceStorage()): LocalProfileStore {
  let owner: ProfileOwner = null
  const read = () => {
    try {
      return parseProfile(storage?.getItem(storageKey(owner)) ?? null)
    } catch {
      return EMPTY_PROFILE
    }
  }
  let current = read()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  const update = (next: LocalProfile) => {
    if (next === current) return
    current = next
    try {
      storage?.setItem(storageKey(owner), JSON.stringify({ version: STORAGE_VERSION, ...next }))
    } catch {
      // Storage full or blocked: kept for this visit only.
    }
    notify()
  }

  // Another tab of the app changed this profile.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey(owner)) return
    current = read()
    notify()
  }

  return {
    subscribe: (listener) => {
      listeners.add(listener)
      if (listeners.size === 1 && typeof window !== 'undefined') window.addEventListener('storage', onStorage)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
      }
    },
    getSnapshot: () => current,
    setOwner: (next) => {
      if (next === owner) return
      owner = next
      current = read()
      notify()
    },
    recordGame: (record) => update(withRecordedGame(current, record)),
    setNickname: (nickname) => update({ ...current, nickname: nickname.trim().slice(0, NAME_MAX_LENGTH) }),
    clearGames: () => update({ ...current, statistics: EMPTY_STATISTICS, games: [] }),
  }
}

// The device's profile, shared by the app.
export const localProfile = createLocalProfileStore()
