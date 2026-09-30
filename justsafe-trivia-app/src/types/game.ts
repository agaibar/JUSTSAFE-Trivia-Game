import type { CategoryId, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

export type GameMode = 'quiz' | 'challenge' | 'facilitator'

// Question → Feedback → Progress → Question | Completed
export type GamePhase = 'question' | 'feedback' | 'progress' | 'completed'

// Session size and selected categories are configuration, not domain limits.
export interface SessionConfig {
  mode: GameMode
  categoryIds: CategoryId[]
  questionCount: number
}

// Content the engine works on. Passed in as an argument, never imported by the engine.
export interface SessionContent {
  questions: Question[]
  elements: ResilienceElement[]
}

export interface AnswerRecord {
  questionId: string
  selectedOptionId: string
  isCorrect: boolean
}

// Progress is derived from `answers`, never stored.
export interface GameSession {
  config: SessionConfig
  questionIds: string[]
  currentIndex: number
  phase: GamePhase
  answers: AnswerRecord[]
  unlockedElementIds: string[]
  lastNewlyUnlockedIds: string[]
}

export type GameAction =
  | { type: 'ANSWER'; optionId: string }
  | { type: 'CONTINUE' }
  | { type: 'RESTART' }
