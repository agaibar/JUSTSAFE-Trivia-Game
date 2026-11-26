// All Quiz wording in one place: whole sentences built from templates, so a future
// translation can reorder them without touching components.
import type { DurationEstimate } from '@/core/quiz/duration'
import type { QuizAvailability } from '@/core/quiz/questionPlan'
import type { PieceState } from '@/core/quiz/quizProgress'
import type { Category } from '@/types/question'
import type { QuizDifficulty, TimePerQuestion } from '@/types/quiz'

// "both" is Basic + Challenge, not a third difficulty.
export const DIFFICULTY_LABELS: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Basic + Challenge',
}

// The time per question, as the set-up summaries say it (every mode).
export const timeLabel = (time: TimePerQuestion) => (time === null ? 'No time limit' : `${time} seconds per question`)

// The time per question as a slider (every set-up): more time to the right, "No limit" at
// the end. The options themselves are the shared TIME_PER_QUESTION_OPTIONS.
export const TIME_SLIDER_LABEL = 'Time per question'
export const TIME_SLIDER_HINT = 'How long each player has to answer.'
export type TimeStepValue = 'none' | `${Exclude<TimePerQuestion, null>}`
export const timeValue = (time: TimePerQuestion): TimeStepValue =>
  time === null ? 'none' : (String(time) as TimeStepValue)
export const fromTimeValue = (value: TimeStepValue): TimePerQuestion =>
  value === 'none' ? null : (Number(value) as TimePerQuestion)
export const timeSliderSteps = (options: readonly TimePerQuestion[]) =>
  [...options.filter((t) => t !== null), ...options.filter((t) => t === null)].map((time) => ({
    value: timeValue(time),
    label: time === null ? 'No time limit' : `${time} seconds`,
    // A no-break space: the mark never splits into "30" / "s" with Extra large text.
    mark: time === null ? 'No limit' : `${time}\u00a0s`,
  }))

const DIFFICULTY_SUMMARY: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Basic + Challenge',
}

export const defaultPlayerName = (number: number) => `Player ${number}`
export const turnLabel = (name: string) => `${name}'s turn`
export const nextTurnLabel = (name: string) => `Next: ${turnLabel(name)}`

// Create room's Game mode card (the set-ups on this device say it on the pre-game screen).
export const QUIZ_DESCRIPTION =
  'Answer questions from the four categories and learn from each answer. At the end, see how you did in each category.'
// The set-up's Game mode card: one sentence for the choice (the full description is on
// the pre-game screen).
export const QUIZ_SETUP_DESCRIPTION = 'Answer questions and learn from each answer.'
export const PLAYERS_HINT = 'Players take turns on this device; each answers their own questions.'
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

// Learning-oriented, never competitive. The last line is also the One device result's
// learning line (under "Results").
export const CHANCE_TO_LEARN = 'Every question is a chance to learn.'

export function encouragement({ correct, answered }: { correct: number; answered: number }): string {
  if (answered > 0 && correct === answered) return 'Excellent! You answered every question correctly.'
  if (correct * 2 >= answered) return 'Well done! You are building strong climate knowledge.'
  return `${CHANCE_TO_LEARN} Play again to keep growing your climate knowledge.`
}

// Phones and tablets (2026-11-25): one sentence under the result, never two.
export function encouragementShort(score: { correct: number; answered: number }): string {
  const { correct, answered } = score
  if (answered > 0 && correct === answered) return 'Excellent! Every answer correct.'
  if (correct * 2 >= answered) return 'Well done! Strong climate knowledge.'
  return CHANCE_TO_LEARN
}

export const categoryResultText = ({ correct, total }: { correct: number; total: number }) =>
  `${correct} correct of ${total}`

// The Quiz has no Resilience Kit: its result is the score in each category. Internally
// each category's result is still a "piece" of quizProgress (state 'complete' = every
// question of the category right); only the wording below reaches the player.

export const RESULTS_BY_CATEGORY = 'Results by category'

// The only state label shown on the Result: a category with 0 or some correct answers
// shows just its score.
export const COMPLETE_LABEL = 'All correct'

type PieceInput = { name: string; area: string; correct: number; total: number; state: PieceState }

// Kit reward lines after a correct answer. No longer shown in the Quiz (it has no Kit);
// kept with its tests until the reward logic is retired.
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

// Every category of the game is read, as on the screen: its name and score, plus
// "All correct" when every answer was right. Categories not in this game are not shown,
// so not read. Nothing is read after the categories.
function pieceSpeech(p: PieceInput): string[] {
  if (p.state === 'not-in-game') return []
  if (p.state === 'complete') return [`${p.name}. ${categoryResultText(p)}. ${COMPLETE_LABEL}.`]
  return [`${p.name}. ${categoryResultText(p)}.`]
}

type PlayerResultInput = { name: string; score: { correct: number; answered: number }; pieces: PieceInput[] }

// Multiplayer result, in screen order: for each player (most correct first), their name and
// total, then their categories — the same wording as Single Player.
export function multiplayerResultSpeech(players: PlayerResultInput[]): string[] {
  return [
    `${RESULT_LABEL}.`,
    CHANCE_TO_LEARN,
    ...players.flatMap((p) => [`${p.name}. ${progressText(p.score)}.`, ...p.pieces.flatMap(pieceSpeech)]),
  ]
}

// Read in screen order: what happened, then the results by category.
export function quizResultSpeech(input: ResultSpeechInput): string[] {
  return [
    `${RESULT_LABEL}.`,
    `${progressText(input.score)}.`,
    encouragement(input.score),
    `${RESULTS_BY_CATEGORY}.`,
    ...input.pieces.flatMap(pieceSpeech),
  ]
}

// The set-up screen (Single Player and One device; both games).
export const SETUP_TEXT = {
  singlePlayer: 'Single Player',
  oneDevice: 'One device',
  intro: 'Set up your game.',
  introOneDevice: 'Multiplayer · Set up your game.',
  players: 'Players',
  playerNames: 'Player names',
  questions: 'Questions',
  questionsPerPlayer: 'Questions per player',
  yourGame: 'Your game',
  startTrivia: 'Start Trivia',
  startQuiz: 'Start Quiz',
  categories: 'Categories',
  categoriesHint: 'Choose one or more.',
  difficulty: 'Difficulty',
  difficultyHint: 'Choose one or both.',
} as const

// A player's name field on One device: "Player 2 name".
export const playerNameLabel = (number: number) => `${defaultPlayerName(number)} name`

// The Quiz result's actions and title with several players.
export const QUIZ_RESULT_TEXT = {
  results: 'Results',
  changeSettings: 'Change settings',
} as const
