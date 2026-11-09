// Accounts and saved games, as the frontend uses them. The backend's JSON (snake_case) is
// converted in src/services/accountApi.ts, the only place that knows its shape.

export interface Profile {
  displayName: string
  // ISO 3166-1 alpha-2 code, or '' when not set.
  country: string
  birthYear: number | null
  photoUrl: string | null
}

export interface Account {
  email: string
  // Not verified yet: the account works (sign in, play, save, profile); the interface
  // says so and offers to send the link again.
  emailVerified: boolean
  profile: Profile
}

// Statistics: absolute counts only (never percentages), derived by the backend from the
// account's saved games.
export interface Statistics {
  trivia: { gamesPlayed: number; gamesWon: number; questionsAnswered: number; correctAnswers: number } & StatBreakdown
  quiz: { gamesPlayed: number; questionsAnswered: number; correctAnswers: number } & StatBreakdown
}

// Games played per play mode (accounts never hold games on several devices: 0 there).
export type ModeCounts = { single: number; oneDevice: number; multiDevice: number }
// Questions per category id (a category with none may be absent).
export type CategoryCounts = Partial<Record<string, number>>

// The totals broken down, from the same games. Absent on a device's statistics stored
// before the breakdowns existed (its totals then include games not broken down).
export interface StatBreakdown {
  gamesByMode?: ModeCounts
  answeredByCategory?: CategoryCounts
  correctByCategory?: CategoryCounts
}

export type SavedGameType = 'trivia' | 'quiz'
export type SavedPlayMode = 'single' | 'one_device'

// What is sent when a signed-in player finishes a game: the account holder's results
// (Player 1) for every category of the game. Never question texts, answers or the other
// players' names.
export interface FinishedGame {
  // Chosen once per game: a retried save is stored once.
  clientGameId: string
  gameType: SavedGameType
  playMode: SavedPlayMode
  playerCount: number
  difficulty: 'basic' | 'challenge' | 'both'
  // Trivia only.
  partsPerPiece?: number
  // Trivia only: the account holder answered their final question right.
  won?: boolean
  categories: { categoryId: string; answered: number; correct: number }[]
}

// A saved game as the profile lists it, with the figures the backend derives.
export interface SavedGame {
  id: number
  gameType: SavedGameType
  playMode: SavedPlayMode
  playerCount: number
  finishedAt: string
  questionsAnswered: number
  correctAnswers: number
  // Trivia only (null for a Quiz).
  kitPiecesCompleted: number | null
  totalPieces: number
  won: boolean | null
}
