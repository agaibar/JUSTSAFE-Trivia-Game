import type { CategoryId } from '@/types/question'

// Quiz: a fixed number of questions per player, learning progress per category.
// No Resilience Kit completion (that belongs to Trivia).

export type QuizDifficulty = 'basic' | 'challenge' | 'both'

export const QUESTIONS_PER_PLAYER_OPTIONS = [5, 10, 15] as const
export type QuestionsPerPlayer = (typeof QUESTIONS_PER_PLAYER_OPTIONS)[number]

export const MAX_PLAYERS = 4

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
}

// One resolved question. Progress and results are derived from these, never stored.
export interface QuizAnswer {
  playerId: string
  questionId: string
  categoryId: CategoryId
  selectedOptionId: string
  isCorrect: boolean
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
