import type { AnswerOption, CategoryId, Difficulty } from '@/types/question'
import type { Player, QuizDifficulty, TimePerQuestion } from '@/types/quiz'

// A finished game as this device remembers it (local history: the last few games). Self-
// contained: every question is copied as it was played (texts, options, the correct one),
// so a record stays readable when the question bank changes or is translated. Results
// (score, Kit pieces, won) are derived from `questions`, never stored.
//
// Kept on the device only. When accounts store history, the same shape can be sent (the
// id is a client game id, as FinishedGame's).

export const GAME_RECORD_VERSION = 1

export type RecordedPlayMode = 'single' | 'one_device' | 'multi_device'

// One question of the game, with who answered it and how.
export interface RecordedQuestion {
  questionId: string
  categoryId: CategoryId
  difficulty: Difficulty
  prompt: string
  options: AnswerOption[]
  correctOptionId: string
  playerId: string
  // Null when the time ran out.
  selectedOptionId: string | null
  isCorrect: boolean
  timedOut?: true
  // Trivia: a final question (the player had the four Kit pieces).
  final?: true
  // The key message of the question's feedback ("Remember"), as shown after answering.
  takeaway?: string
}

export interface GameRecord {
  version: typeof GAME_RECORD_VERSION
  // A random UUID chosen when the game is recorded.
  id: string
  // ISO date.
  finishedAt: string
  gameType: 'trivia' | 'quiz'
  playMode: RecordedPlayMode
  difficulty: QuizDifficulty
  timePerQuestion: TimePerQuestion
  // Trivia only.
  partsPerPiece?: number
  // As named in the game (One Device: everyone who played on this device).
  players: Player[]
  // Whose game this is on this device: Player 1 locally. Results and statistics are theirs.
  // Null: a session this device facilitated (several devices, facilitator mode) — kept to
  // review every player's answers, never counted as a game this device played.
  holderId: string | null
  // Every category of the game, in the game's order, with its name as shown then.
  categories: { id: CategoryId; name: string }[]
  // In play order.
  questions: RecordedQuestion[]
  // Trivia played with the final question (2026-11-08): the game is won by answering it
  // right. Absent on older records: won with the four pieces, as they were played.
  finalRule?: true
}
