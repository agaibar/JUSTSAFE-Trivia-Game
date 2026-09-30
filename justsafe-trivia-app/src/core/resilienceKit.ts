import type { GameSession } from '@/types/game'
import type { CategoryId, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

// Progress (0–100) of one category within a session:
// correct answers in that category ÷ that category's questions in the session.
export function calculateCategoryProgress(
  session: GameSession,
  questions: Question[],
  categoryId: CategoryId,
): number {
  const categoryQuestionIds = new Set(
    questions
      .filter((q) => q.categoryId === categoryId && session.questionIds.includes(q.id))
      .map((q) => q.id),
  )
  if (categoryQuestionIds.size === 0) return 0

  const correct = session.answers.filter(
    (a) => a.isCorrect && categoryQuestionIds.has(a.questionId),
  ).length

  // Multiply first to keep exact values (3/5 → 60, not 60.000…01).
  return (correct * 100) / categoryQuestionIds.size
}

// Elements of a category whose threshold has been reached and are not yet unlocked.
export function findNewlyUnlocked(
  elements: ResilienceElement[],
  categoryId: CategoryId,
  progress: number,
  alreadyUnlockedIds: string[],
): string[] {
  return elements
    .filter(
      (e) =>
        e.categoryId === categoryId &&
        e.unlockAtProgress <= progress &&
        !alreadyUnlockedIds.includes(e.id),
    )
    .map((e) => e.id)
}
