import type { CategoryId } from '@/types/question'
import type { Player, QuizAnswer, QuizDifficulty, TimePerQuestion } from '@/types/quiz'

// Trivia: roll the die, answer a question of that category, and build the Resilience
// Kit; with its four pieces, the final die gives a final question, and answering it right
// completes the Kit and wins. Variant Normal only (Express later).

// Each Kit piece is complete after this many correct answers in its category.
export const DEFAULT_PARTS_PER_PIECE = 2

// Set-up as data. Trivia always plays every JUSTSAFE category (the objective is the
// whole Kit), so the set-up fills `categoryIds` from the content, not from a choice.
export interface TriviaConfig {
  players: Player[]
  categoryIds: CategoryId[]
  difficulty: QuizDifficulty
  partsPerPiece: number
  // Absent: no limit (as before the timer existed).
  timePerQuestion?: TimePerQuestion
  // Who rolls first (index in players), drawn at random for each new game
  // (drawFirstPlayer). Absent: the first player. The order and the numbers never change.
  firstPlayerIndex?: number
}

// A category face, or a face that lets the player choose any category.
export type DieFace = { kind: 'category'; categoryId: CategoryId } | { kind: 'choose' }

// The answer record is the Quiz's, marked when it answered the final question.
export type TriviaAnswer = QuizAnswer & { final?: true }

// The current turn, from the roll on.
export interface TriviaTurn {
  roll: DieFace
  // Set by a category face, or by the player's choice after a "choose" face.
  categoryId?: CategoryId
  // Drawn as soon as the category is known.
  questionId?: string
  // Rolled with the four pieces: the final die (categories only) and its final question.
  final?: true
}

// roll → rolled (the result is shown; Continue) → (choose →) question → feedback →
// roll (next turn) | completed. Never advanced automatically.
export type TriviaPhase = 'roll' | 'rolled' | 'choose' | 'question' | 'feedback' | 'completed'

export interface TriviaSession {
  config: TriviaConfig
  // Number of questions played before the current one (all players).
  turnIndex: number
  // Whose turn it is (index in config.players). A correct answer keeps the turn (the
  // player rolls again); a wrong answer passes it to the next player.
  playerIndex: number
  phase: TriviaPhase
  // Absent in the 'roll' phase.
  turn?: TriviaTurn
  answers: TriviaAnswer[]
}

export type TriviaAction =
  | { type: 'ROLL' }
  // Only after a "choose" face; Confirm in the interface sends it, never selection.
  | { type: 'CHOOSE_CATEGORY'; categoryId: CategoryId }
  | { type: 'ANSWER'; optionId: string }
  // After the die result, and after the learning state.
  | { type: 'CONTINUE' }
  // The time per question ran out (sent by the clock, never by a player): the option
  // selected but not confirmed, if any, is the answer (2026-12-15, replacing D9); with none,
  // a wrong answer with no option, as on the server (backend/play/rules/trivia_game.py `timeout`).
  | { type: 'TIMEOUT'; selectedOptionId?: string | null }
