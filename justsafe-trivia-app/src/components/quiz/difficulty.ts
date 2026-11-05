import type { Difficulty } from '@/types/question'
import type { QuizDifficulty } from '@/types/quiz'

// The two difficulties of the questions. "both" is Basic + Challenge, not a third level.
export const DIFFICULTY_LEVELS: Difficulty[] = ['basic', 'challenge']

// The levels a difficulty plays.
export const levelsOf = (difficulty: QuizDifficulty): Difficulty[] =>
  difficulty === 'both' ? DIFFICULTY_LEVELS : [difficulty]

// Ticking or unticking one level. Unticking the only one left changes nothing: at least
// one difficulty is always played.
export function toggleLevel(difficulty: QuizDifficulty, level: Difficulty): QuizDifficulty {
  const levels = levelsOf(difficulty)
  const next = levels.includes(level)
    ? levels.filter((l) => l !== level)
    : DIFFICULTY_LEVELS.filter((l) => l === level || levels.includes(l))
  if (next.length === 0) return difficulty
  return next.length === 2 ? 'both' : next[0]
}
