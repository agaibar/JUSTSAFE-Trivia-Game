// The data of a player's result: their four Kit pieces, each with its figures and the
// questions of that category (Player → 4 categories → questions). Pure, so the result
// screens only present it and tests can check it.
import { TIMED_OUT_ANSWER } from '@/components/trivia/triviaText'
import {
  triviaCategoryStats,
  triviaKit,
  type TriviaCategoryStats,
  type TriviaPiece,
} from '@/core/trivia/triviaProgress'
import type { CategoryId, Question } from '@/types/question'
import type { TriviaSession } from '@/types/trivia'

// One answered question, for the review.
export type TriviaReviewItem = {
  // Position in the player's game (1-based), as during play ("Question 4").
  number: number
  prompt: string
  selected: string
  isCorrect: boolean
  // A final question (the player had the four Kit pieces).
  final?: boolean
  // Only after a wrong answer: a correct answer is not repeated.
  correct?: string
  // The key message of the question's feedback ("Remember").
  takeaway: string
}

export type TriviaCategoryReview = {
  categoryId: CategoryId
  piece: TriviaPiece
  stats: TriviaCategoryStats
  questions: TriviaReviewItem[]
}

// Every category of the game (Kit order), each with the player's piece, figures and
// questions in play order. A category the player never played has no questions.
export function triviaReview(session: TriviaSession, bank: Question[], playerId: string): TriviaCategoryReview[] {
  const items = session.answers
    .filter((a) => a.playerId === playerId)
    .flatMap((answer, index) => {
      const question = bank.find((q) => q.id === answer.questionId)
      if (!question) return []
      const textOf = (id: string | null) => question.options.find((o) => o.id === id)?.text ?? ''
      const item: TriviaReviewItem = {
        number: index + 1,
        prompt: question.prompt,
        selected: answer.timedOut ? TIMED_OUT_ANSWER : textOf(answer.selectedOptionId),
        isCorrect: answer.isCorrect,
        ...(answer.final ? { final: true } : {}),
        correct: answer.isCorrect ? undefined : textOf(question.correctOptionId),
        takeaway: question.feedback.takeaway,
      }
      return [{ categoryId: answer.categoryId, item }]
    })
  const stats = triviaCategoryStats(session, playerId)
  return triviaKit(session, playerId).map((piece) => ({
    categoryId: piece.categoryId,
    piece,
    stats: stats.find((s) => s.categoryId === piece.categoryId) ?? {
      categoryId: piece.categoryId,
      correct: 0,
      answered: 0,
    },
    questions: items.filter((i) => i.categoryId === piece.categoryId).map((i) => i.item),
  }))
}

export type ReviewFilter = 'all' | 'incorrect'

// The questions a filter shows: all of them, or only the wrong answers.
export const filterReview = (questions: TriviaReviewItem[], filter: ReviewFilter) =>
  filter === 'all' ? questions : questions.filter((q) => !q.isCorrect)
