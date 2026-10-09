// Everything a player has achieved, derived from the answers (never stored):
// learning progress, results per category and the Resilience Kit.
//
// Quiz Resilience Kit: FOUR CATEGORIES = FOUR KIT PIECES. Each piece is its category's
// result (correct answers ÷ that category's questions for the player); there are no
// separate elements or unlock thresholds. Single player: a learning achievement, never
// a score or a victory condition.
import type { CategoryId, Question } from '@/types/question'
import type { QuizSession } from '@/types/quiz'

export type Score = { correct: number; answered: number }

export function playerScore(session: QuizSession, playerId: string): Score {
  const answers = session.answers.filter((a) => a.playerId === playerId)
  return { correct: answers.filter((a) => a.isCorrect).length, answered: answers.length }
}

export type CategoryResult = { categoryId: CategoryId; correct: number; total: number }

// One entry per selected category, in configuration order: correct answers and the
// number of questions the player gets in that category.
export function categoryResults(
  session: QuizSession,
  questions: Question[],
  playerId: string,
): CategoryResult[] {
  const categoryOf = new Map(questions.map((q) => [q.id, q.categoryId]))
  const planned = session.questionIdsByPlayer[playerId] ?? []
  return session.config.categoryIds.map((categoryId) => ({
    categoryId,
    correct: session.answers.filter(
      (a) => a.playerId === playerId && a.categoryId === categoryId && a.isCorrect,
    ).length,
    total: planned.filter((id) => categoryOf.get(id) === categoryId).length,
  }))
}

// Category not selected: not in this game · 0 correct: not started (locked) ·
// some correct: in progress · all correct: complete.
export type PieceState = 'not-in-game' | 'locked' | 'in-progress' | 'complete'

export function pieceState({ correct, total }: { correct: number; total: number }): PieceState {
  if (total === 0) return 'not-in-game'
  if (correct === 0) return 'locked'
  return correct >= total ? 'complete' : 'in-progress'
}

export type KitPiece = CategoryResult & { state: PieceState }

// The whole Kit: always one piece per JUSTSAFE category (`allCategoryIds`, in content
// order); categories not selected for this game are 'not-in-game'.
export function kitPieces(
  session: QuizSession,
  questions: Question[],
  playerId: string,
  allCategoryIds: CategoryId[],
): KitPiece[] {
  const results = categoryResults(session, questions, playerId)
  return allCategoryIds.map((categoryId) => {
    const result = results.find((r) => r.categoryId === categoryId) ?? { categoryId, correct: 0, total: 0 }
    return { ...result, state: pieceState(result) }
  })
}

// The small reward after an answer, only when it was correct. During the round it
// counts only the category's questions already answered (`total` = encountered), so it
// never reveals how many more questions of that category are coming. The piece is
// complete only when every question of the category has been answered correctly and
// none is left in the game; the final result uses the full plan (kitPieces).
export function rewardForLastAnswer(
  session: QuizSession,
  questions: Question[],
  playerId: string,
): KitPiece | undefined {
  const last = session.answers.findLast((a) => a.playerId === playerId)
  if (!last?.isCorrect) return undefined
  const seen = session.answers.filter((a) => a.playerId === playerId && a.categoryId === last.categoryId)
  const correct = seen.filter((a) => a.isCorrect).length
  const planned = categoryResults(session, questions, playerId).find((r) => r.categoryId === last.categoryId)
  const complete = correct === seen.length && seen.length === planned?.total
  return {
    categoryId: last.categoryId,
    correct,
    total: seen.length,
    state: complete ? 'complete' : 'in-progress',
  }
}
