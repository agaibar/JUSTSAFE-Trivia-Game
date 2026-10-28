import type { CategoryId } from '@/types/question'

// Quiz: a fixed number of questions per player, learning progress per category.
// No Resilience Kit completion (that belongs to Trivia).

export type QuizDifficulty = 'basic' | 'challenge' | 'both'

export const QUESTIONS_PER_PLAYER_OPTIONS = [5, 10, 15] as const
export type QuestionsPerPlayer = (typeof QUESTIONS_PER_PLAYER_OPTIONS)[number]

export const MAX_PLAYERS = 4

// Seconds per question, or null for no limit: the same options in every mode (D9). Enforced
// by the server in multiplayer Trivia, by this device in Single Player and One Device.
export const TIME_PER_QUESTION_OPTIONS = [null, 30, 40, 50, 60] as const
export type TimePerQuestion = (typeof TIME_PER_QUESTION_OPTIONS)[number]

export interface Player {
  id: string
  name: string
}

// Set-up as data. Who controls the game (this device, a facilitator, an online host)
// will be a separate field when a second option exists; today it is always this device.
export interface QuizConfig {
  players: Player[]
  questionsPerPlayer: QuestionsPerPlayer
  categoryIds: CategoryId[]
  difficulty: QuizDifficulty
  // Absent: no limit (as before the timer existed).
  timePerQuestion?: TimePerQuestion
}

// One resolved question. Progress and results are derived from these, never stored.
export interface QuizAnswer {
  playerId: string
  questionId: string
  categoryId: CategoryId
  // Null when the time ran out before an answer was confirmed.
  selectedOptionId: string | null
  isCorrect: boolean
  // The time ran out (never correct). The same shape as the server's answers.
  timedOut?: true
}

// question → feedback → question (next turn) | completed
export type QuizPhase = 'question' | 'feedback' | 'completed'

export interface QuizSession {
  config: QuizConfig
  // Each player's own questions, in the order they will be asked.
  questionIdsByPlayer: Record<string, string[]>
  // Position in the turn sequence (see getCurrentTurn); turn order itself is a
  // policy of local play, kept out of the answer logic.
  turnIndex: number
  phase: QuizPhase
  answers: QuizAnswer[]
}

export type QuizAction =
  // Commits the current player's answer: sent on "Confirm answer", never on selection.
  | { type: 'ANSWER'; optionId: string }
  | { type: 'CONTINUE' }
  // The time per question ran out (sent by the device's clock, never by a player).
  | { type: 'TIMEOUT' }
