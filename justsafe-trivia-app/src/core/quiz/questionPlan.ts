// Which questions each player gets. Pure: content and randomness are passed in.
import { shuffle, type Random } from '@/core/random'
import type { CategoryId, Question } from '@/types/question'
import type { QuizConfig } from '@/types/quiz'

// Questions of the selected categories and difficulty ('both' = Basic + Challenge).
export function filterQuizPool(questions: Question[], config: QuizConfig): Question[] {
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

type Split = { base: number; remainder: number; available: Map<CategoryId, number> }

// Every player gets the same split: questionsPerPlayer shared as evenly as possible
// across the categories; the remainder goes to some categories, one extra each.
function split(pool: Question[], config: QuizConfig): Split {
  const count = config.categoryIds.length
  const available = new Map(config.categoryIds.map((id) => [id, 0]))
  for (const q of pool) available.set(q.categoryId, (available.get(q.categoryId) ?? 0) + 1)
  return {
    base: Math.floor(config.questionsPerPlayer / count),
    remainder: config.questionsPerPlayer % count,
    available,
  }
}

// Categories that can take one extra question for every player.
function canTakeExtra({ base, available }: Split, players: number): CategoryId[] {
  return [...available].filter(([, n]) => n >= (base + 1) * players).map(([id]) => id)
}

// Every player needs different questions, so demand is multiplied by the players.
export function checkQuizAvailability(questions: Question[], config: QuizConfig): QuizAvailability {
  if (config.categoryIds.length === 0) return { ok: false, reason: 'no-categories' }
  const players = config.players.length
  const s = split(filterQuizPool(questions, config), config)
  const enoughForBase = [...s.available.values()].every((n) => n >= s.base * players)
  const enoughForRemainder = canTakeExtra(s, players).length >= s.remainder
  return enoughForBase && enoughForRemainder ? { ok: true } : { ok: false, reason: 'not-enough-questions' }
}

// Each player's questions, in asking order. The categories receiving the remainder
// are chosen at random once per game (the same for all players), so no category is
// systematically favoured. Players never share a question.
export function planQuizQuestions(
  questions: Question[],
  config: QuizConfig,
  random: Random,
): Record<string, string[]> {
  if (!checkQuizAvailability(questions, config).ok) {
    throw new Error('Not enough questions for this Quiz configuration.')
  }
  const pool = filterQuizPool(questions, config)
  const s = split(pool, config)
  const players = config.players
  const extras = new Set(shuffle(canTakeExtra(s, players.length), random).slice(0, s.remainder))

  const plan: Record<string, string[]> = Object.fromEntries(players.map((p) => [p.id, []]))
  for (const categoryId of config.categoryIds) {
    const perPlayer = s.base + (extras.has(categoryId) ? 1 : 0)
    const drawn = shuffle(
      pool.filter((q) => q.categoryId === categoryId),
      random,
    )
    players.forEach((player, index) => {
      plan[player.id].push(...drawn.slice(index * perPlayer, (index + 1) * perPlayer).map((q) => q.id))
    })
  }
  // Mix categories within each player's round.
  for (const player of players) plan[player.id] = shuffle(plan[player.id], random)
  return plan
}
