// All Trivia wording in one place: whole sentences built from templates, so a future
// translation can reorder them without touching components.
import { progressText } from '@/components/quiz/quizText'
import type { QuizAvailability } from '@/core/quiz/questionPlan'
import type { TriviaPiece, TriviaReward } from '@/core/trivia/triviaProgress'
import type { QuizDifficulty } from '@/types/quiz'

const DIFFICULTY_SUMMARY: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Basic + Challenge',
}

// Short description of the game mode on the set-up page.
export const TRIVIA_DESCRIPTION =
  'Roll the die, answer a question from that category and build your Resilience Kit. The game ends when your Kit is complete.'

type SummaryInput = { difficulty: QuizDifficulty; totalCategories: number; partsPerPiece: number }

// "Trivia · Basic · All 4 categories" / "Complete your Resilience Kit: 2 correct answers in each category"
// No duration: a Trivia game lasts until the Kit is complete.
export function triviaSummaryLines(input: SummaryInput): { main: string; detail: string } {
  return {
    main: ['Trivia', DIFFICULTY_SUMMARY[input.difficulty], `All ${input.totalCategories} categories`].join(' · '),
    detail: `Complete your Resilience Kit: ${input.partsPerPiece} correct answers in each category`,
  }
}

// Trivia always plays every category, so only the difficulty can be changed.
export function triviaAvailabilityMessage(availability: QuizAvailability): string | null {
  if (availability.ok) return null
  return 'There are no questions for one of the categories at this difficulty. Choose another difficulty.'
}

// --- Die ---

export const ROLL_TITLE = 'Roll the die'
// While the die spins (the result is not shown or read until it stops).
export const ROLLING_TITLE = 'Rolling the die…'
export const ROLL_HINT = 'The die shows a category, or lets you choose one.'
export const ROLL_BUTTON = 'Roll the die'
export const CONTINUE_BUTTON = 'Continue'
export const CHOOSE_FACE_LABEL = 'Choose'

// The die result, as text: the heading of the result screen (focused, so screen
// readers hear it) and the start of its automatic reading.
export function rolledTitle(categoryName: string | null): string {
  return categoryName ? `You rolled: ${categoryName}` : `You rolled: ${CHOOSE_FACE_LABEL}`
}

export function rolledDetail(categoryName: string | null): string {
  return categoryName
    ? `Your next question is about ${categoryName}.`
    : 'You can choose the category of your next question.'
}

// --- Choose a category ---

export const CHOOSE_TITLE = 'Choose a category'
export const CHOOSE_HINT = 'Your Resilience Kit progress is shown for each category.'
export const CHOOSE_BUTTON = 'Confirm category'
export const CHOOSE_MISSING = 'Choose a category first.'

// The progress of one Kit piece, e.g. "1 of 2 parts" or "Complete".
export function pieceProgressText({ parts, partsPerPiece, state }: TriviaPiece): string {
  return state === 'complete' ? 'Complete' : `${parts} of ${partsPerPiece} parts`
}

// --- Resilience Kit row (always visible during the game) ---

export const KIT_ROW_LABEL = 'Your Resilience Kit'

// Compact visible progress: "0/2", "1/2"; a complete piece shows "Complete" where it
// fits and a tick otherwise (its accessible name always says "Complete").
export const shortPieceProgress = ({ parts, partsPerPiece }: TriviaPiece) => `${parts}/${partsPerPiece}`

// Accessible name of a Kit piece, e.g. "Climate Justice: 1 of 2 parts".
export const kitPieceLabel = (name: string, piece: TriviaPiece) => `${name}: ${pieceProgressText(piece)}`

// --- Question ---

export const NEXT_TURN_BUTTON = 'Next turn'

// The reward in the learning state (shown and read after the feedback), or nothing
// after a wrong answer. A piece that was already complete is framed positively.
export function triviaRewardLines(
  reward: TriviaReward,
  category: { name: string; resilienceArea: string },
): { title: string; detail: string; complete: boolean } | undefined {
  const { name, resilienceArea: area } = category
  switch (reward.kind) {
    case 'none':
      return undefined
    case 'already-complete':
      return {
        title: `Your ${name} Kit piece is already complete`,
        detail: 'This question still helps you learn.',
        complete: false,
      }
    case 'part':
      if (!reward.pieceCompleted) {
        return {
          title: `You earned a part of your ${name} Kit piece!`,
          detail: `${pieceProgressText(reward.piece)} — it builds your ${area}.`,
          complete: false,
        }
      }
      return {
        title: `${name} Kit piece complete!`,
        detail: reward.kitCompleted
          ? `It builds your ${area}. Your whole Resilience Kit is complete!`
          : `It builds your ${area}.`,
        complete: true,
      }
  }
}

// --- Result ---

export const RESULT_LABEL = 'Trivia complete'
export const RESULT_TITLE = 'Congratulations!'
export const RESULT_KIT_COMPLETE = 'Your Resilience Kit is complete.'
export const PLAY_AGAIN_BUTTON = 'Play again'
export const BACK_TO_START_BUTTON = 'Back to start'

export const resultSummary = (pieces: number, questions: number) =>
  `You completed all ${pieces} pieces in ${questions} ${questions === 1 ? 'question' : 'questions'}.`

type ResultSpeechInput = { questions: number; pieces: { name: string }[] }

// Read in screen order: the congratulation, the summary, then each piece (all complete).
// The question details are closed at first, so they are not read.
export function triviaResultSpeech({ questions, pieces }: ResultSpeechInput): string[] {
  return [
    RESULT_TITLE,
    RESULT_KIT_COMPLETE,
    resultSummary(pieces.length, questions),
    ...pieces.map((p) => `${p.name}. Complete.`),
  ]
}

// --- Question details: each Kit piece on the result opens its category's questions ---

export const REVIEW_HINT = 'Select a piece to review its questions.'
export const FILTER_LEGEND = 'Show'
export const FILTER_ALL = 'All'
export const FILTER_INCORRECT = 'Incorrect only'
export const NO_INCORRECT = 'No incorrect answers in this category.'
// Announced when the filter changes, e.g. "2 questions shown".
export const questionsShownText = (count: number) => `${count} ${count === 1 ? 'question' : 'questions'} shown`
export const YOUR_ANSWER_LABEL = 'Your answer'
export const CORRECT_ANSWER_LABEL = 'Correct answer'
// The same verdicts as the learning state: a wrong answer is a learning moment.
export const answerVerdict = (isCorrect: boolean) => (isCorrect ? 'Correct' : 'Not quite')
// e.g. "2 correct of 3 questions".
export const categoryDetailsText = progressText
export const questionLabel = (number: number) => `Question ${number}`
