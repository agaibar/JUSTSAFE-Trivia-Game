// Which question a Trivia turn gets, drawn during play once the category is known.
// Pure: content and randomness are passed in.
import { filterQuizPool } from '@/core/quiz/questionPlan'
import type { Random } from '@/core/random'
import type { CategoryId, Question } from '@/types/question'
import type { TriviaConfig } from '@/types/trivia'

// A random question of the category and difficulty among those asked the fewest times
// in the game: no repetition until every question of the category has been asked, then
// they start over. `askedIds` is every question asked so far in the game, to any player.
export function drawTriviaQuestion(
  questions: Question[],
  config: Pick<TriviaConfig, 'difficulty'>,
  categoryId: CategoryId,
  askedIds: string[],
  random: Random,
): string | undefined {
  const pool = filterQuizPool(questions, { categoryIds: [categoryId], difficulty: config.difficulty })
  if (pool.length === 0) return undefined
  const timesAsked = (q: Question) => askedIds.filter((id) => id === q.id).length
  const fewest = Math.min(...pool.map(timesAsked))
  const candidates = pool.filter((q) => timesAsked(q) === fewest)
  return candidates[Math.floor(random() * candidates.length)].id
}
