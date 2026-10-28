// All Quiz wording in one place: whole sentences built from templates, so a future
// translation can reorder them without touching components.
import type { DurationEstimate } from '@/core/quiz/duration'
import type { QuizAvailability } from '@/core/quiz/questionPlan'
import type { PieceState } from '@/core/quiz/quizProgress'
import type { Category } from '@/types/question'
import type { QuizDifficulty, TimePerQuestion } from '@/types/quiz'

export const DIFFICULTY_LABELS: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Both',
}

// The time per question, as the set-up summaries say it (every mode).
export const timeLabel = (time: TimePerQuestion) => (time === null ? 'No time limit' : `${time} seconds per question`)

const DIFFICULTY_SUMMARY: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Basic + Challenge',
}

export const defaultPlayerName = (number: number) => `Player ${number}`
export const turnLabel = (name: string) => `${name}'s turn`
export const nextTurnLabel = (name: string) => `Next: ${turnLabel(name)}`

// Short description of the selected game mode on the set-up page.
export const QUIZ_DESCRIPTION =
  "Answer the questions and learn how you build your Resilience Kit. At the end, you'll see your results by category."
export const PLAYERS_HINT = 'Players take turns on this device. Each player answers their own questions.'
export const NO_ANSWERS_YET = 'No questions yet'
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
    : 'There are no questions for one of the selected categories at this difficulty. Choose other categories or both difficulties.'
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

// The only state label shown on the Result: a piece with 0 or partial progress shows
// just its score.
export const COMPLETE_LABEL = 'Complete'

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
  if (p.state === 'complete') return [`${p.name}. ${categoryResultText(p)}. ${COMPLETE_LABEL}.`]
  return []
}

type PlayerResultInput = { name: string; score: { correct: number; answered: number }; pieces: PieceInput[] }

// Multiplayer result, in screen order: for each player (setup order), their name and
// total, then their Kit pieces with progress — the same piece wording as Single Player.
export function multiplayerResultSpeech(players: PlayerResultInput[]): string[] {
  return [
    `${RESULT_LABEL}.`,
    ...players.flatMap((p) => [`${p.name}. ${progressText(p.score)}.`, ...p.pieces.flatMap(pieceSpeech)]),
  ]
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
