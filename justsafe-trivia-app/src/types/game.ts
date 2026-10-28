import type { CategoryId, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

export type GameMode = 'quiz' | 'challenge' | 'facilitator'

// Question → Feedback → Question | Completed
// 'question': the answer is not committed yet (choosing an option is interface state).
// 'feedback': the answer is committed and evaluated; the interface shows what to learn
// and what changed in the Resilience Kit (lastNewlyUnlockedIds).
export type GamePhase = 'question' | 'feedback' | 'completed'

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
  // Null when the time ran out before an answer was confirmed (no option is marked).
  selectedOptionId: string | null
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
  // Commits the answer: sent on "Confirm answer", never on selection.
  | { type: 'ANSWER'; optionId: string }
  | { type: 'CONTINUE' }
  | { type: 'RESTART' }
