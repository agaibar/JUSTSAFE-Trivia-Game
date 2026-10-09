// All Quiz wording in one place: whole sentences built from templates, so a future
// translation can reorder them without touching components.
import type { DurationEstimate } from '@/core/quiz/duration'
import type { QuizAvailability } from '@/core/quiz/questionPlan'
import type { PieceState } from '@/core/quiz/quizProgress'
import type { Category } from '@/types/question'
import type { QuizDifficulty } from '@/types/quiz'

export const DIFFICULTY_LABELS: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Both',
}

const DIFFICULTY_SUMMARY: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Basic + Challenge',
}

export const defaultPlayerName = (number: number) => `Player ${number}`
export const turnLabel = (name: string) => `${name}'s turn`
export const progressText = ({ correct, answered }: { correct: number; answered: number }) =>
  `${correct} correct of ${answered} ${answered === 1 ? 'question' : 'questions'}`

type SummaryInput = {
  // Game mode name, e.g. "Quiz".
  mode: string
  players: number
  questionsPerPlayer: number
  difficulty: QuizDifficulty
  categories: Category[]
  totalCategories: number
  duration: DurationEstimate
}

function categoriesSummary(categories: Category[], total: number): string {
  if (categories.length === 0) return 'No category selected'
  if (categories.length === 1) return categories[0].name
  if (categories.length === total) return `All ${total} categories`
  return `${categories.length} categories`
}

function minutes({ min, max }: DurationEstimate): string {
  return min === max ? `About ${min} minutes` : `About ${min}–${max} minutes`
}

// One player:  "Quiz · 5 questions · Basic · All 4 categories" / "About 5 minutes"
// Multiplayer: "Quiz · 4 players · 5 questions each · Basic + Challenge · All 4 categories"
//              "20 questions in total · About 15–25 minutes"
// "Questions each" is the primary wording; the total is secondary.
export function summaryLines(input: SummaryInput): { main: string; detail: string } {
  const several = input.players > 1
  const main = [
    input.mode,
    ...(several ? [`${input.players} players`] : []),
    `${input.questionsPerPlayer} questions${several ? ' each' : ''}`,
    DIFFICULTY_SUMMARY[input.difficulty],
    categoriesSummary(input.categories, input.totalCategories),
  ].join(' · ')
  const detail = several
    ? `${input.players * input.questionsPerPlayer} questions in total · ${minutes(input.duration)}`
    : minutes(input.duration)
  return { main, detail }
}

export function availabilityMessage(availability: QuizAvailability): string | null {
  if (availability.ok) return null
  return availability.reason === 'no-categories'
    ? 'Choose at least one category.'
    : 'There are not enough questions for this game. Choose fewer questions per player, more categories or both difficulties.'
}

// --- Result ---

export const RESULT_LABEL = 'Round complete'

// Learning-oriented, never competitive.
export function encouragement({ correct, answered }: { correct: number; answered: number }): string {
  if (answered > 0 && correct === answered) return 'Excellent! You answered every question correctly.'
  if (correct * 2 >= answered) return 'Well done! You are building strong climate knowledge.'
  return 'Every question is a chance to learn. Play again to keep building your Resilience Kit.'
}

export const categoryResultText = ({ correct, total }: { correct: number; total: number }) =>
  `${correct} correct of ${total}`

// --- Resilience Kit: one piece per category (names pending validation with the
// partners, so the category name and its resilience area are used for now) ---

export const PIECE_STATE_LABELS: Record<PieceState, string> = {
  'not-in-game': 'Not in this game',
  locked: 'Not started',
  'in-progress': 'In progress',
  complete: 'Complete',
}

export const MASTERED_MESSAGE = "You've mastered this category and completed its Kit piece."

// "Mastered" is only meaningful with enough questions: below this, a complete piece is
// simply "Complete". Used on the final result only, never during the round.
export const MIN_QUESTIONS_FOR_MASTERY = 3
export const isMastered = ({ state, total }: { state: PieceState; total: number }) =>
  state === 'complete' && total >= MIN_QUESTIONS_FOR_MASTERY

type PieceInput = { name: string; area: string; correct: number; total: number; state: PieceState }

// The small reward after a correct answer. Kept modest during the round: "mastered"
// is reserved for the final result.
export function rewardLines(piece: PieceInput): { title: string; detail: string } {
  return piece.state === 'complete'
    ? {
        title: `${piece.name} Kit piece complete!`,
        detail: `You've completed this Kit piece: ${categoryResultText(piece)} — it builds your ${piece.area}.`,
      }
    : {
        title: `Nice! You've made progress on your ${piece.name} Kit piece.`,
        detail: `${categoryResultText(piece)} — it builds your ${piece.area}.`,
      }
}

type ResultSpeechInput = {
  score: { correct: number; answered: number }
  pieces: PieceInput[]
}

// Only the pieces with progress are read: nothing for categories without a correct
// answer (not started, or not in this game), name and score while in progress, and
// "Complete" when complete. Nothing is read after the pieces. The screen shows all four.
function pieceSpeech(p: PieceInput): string[] {
  if (p.state === 'in-progress') return [`${p.name}. ${categoryResultText(p)}.`]
  if (p.state === 'complete') return [`${p.name}. ${categoryResultText(p)}. ${PIECE_STATE_LABELS.complete}.`]
  return []
}

// Read in screen order: what happened, then the Resilience Kit.
export function quizResultSpeech(input: ResultSpeechInput): string[] {
  return [
    `${RESULT_LABEL}.`,
    `${progressText(input.score)}.`,
    encouragement(input.score),
    'Your Resilience Kit.',
    ...input.pieces.flatMap(pieceSpeech),
  ]
}
