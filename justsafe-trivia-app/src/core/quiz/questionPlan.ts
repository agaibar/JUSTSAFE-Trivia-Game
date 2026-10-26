// Which questions each player gets. Pure: content and randomness are passed in.
import { shuffle, type Random } from '@/core/random'
import type { CategoryId, Question } from '@/types/question'
import type { QuizConfig } from '@/types/quiz'

// What the question pool and availability depend on; Trivia uses them too.
type PoolConfig = Pick<QuizConfig, 'categoryIds' | 'difficulty'>

// Questions of the selected categories and difficulty ('both' = Basic + Challenge).
export function filterQuizPool(questions: Question[], config: PoolConfig): Question[] {
  return questions.filter(
    (q) =>
      config.categoryIds.includes(q.categoryId) &&
      (config.difficulty === 'both' || q.difficulty === config.difficulty),
  )
}

export type QuizAvailability =
  | { ok: true }
  | { ok: false; reason: 'no-categories' }
  | { ok: false; reason: 'not-enough-questions' }

// A game can start whenever every selected category has at least one question for the
// chosen difficulty. The number of questions never blocks a game: they are repeated
// when needed (prototype decision, 2026-10-09).
export function checkQuizAvailability(questions: Question[], config: PoolConfig): QuizAvailability {
  if (config.categoryIds.length === 0) return { ok: false, reason: 'no-categories' }
  const pool = filterQuizPool(questions, config)
  const empty = config.categoryIds.some((id) => !pool.some((q) => q.categoryId === id))
  return empty ? { ok: false, reason: 'not-enough-questions' } : { ok: true }
}

// `count` questions from a category, without repeating one until all have been used
// (then it starts over with a new shuffle).
function draw(questions: Question[], count: number, random: Random): string[] {
  const ids: string[] = []
  while (ids.length < count) ids.push(...shuffle(questions, random).map((q) => q.id))
  return ids.slice(0, count)
}

// Each player's questions, in asking order. Every player gets the same number of
// questions per category: questionsPerPlayer shared as evenly as possible across the
// categories, with the remainder going to categories chosen at random once per game
// (the same for all players), so no category is systematically favoured. Each player's
// questions are drawn independently, so players may get the same question.
export function planQuizQuestions(
  questions: Question[],
  config: QuizConfig,
  random: Random,
): Record<string, string[]> {
  if (!checkQuizAvailability(questions, config).ok) {
    throw new Error('There are no questions for this Quiz configuration.')
  }
  const pool = filterQuizPool(questions, config)
  const categories = config.categoryIds
  const base = Math.floor(config.questionsPerPlayer / categories.length)
  const extras = new Set(shuffle(categories, random).slice(0, config.questionsPerPlayer % categories.length))

  return Object.fromEntries(
    config.players.map((player) => {
      const ids = categories.flatMap((categoryId: CategoryId) =>
        draw(
          pool.filter((q) => q.categoryId === categoryId),
          base + (extras.has(categoryId) ? 1 : 0),
          random,
        ),
      )
      // Mix categories within the player's round.
      return [player.id, shuffle(ids, random)]
    }),
  )
}
