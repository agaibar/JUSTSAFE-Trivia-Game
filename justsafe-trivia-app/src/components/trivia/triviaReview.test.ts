import { describe, expect, it } from 'vitest'
import { CORRECT, makeQuestion, WRONG } from '@/core/testFixtures'
import { filterReview, triviaReview } from '@/components/trivia/triviaReview'
import type { CategoryId } from '@/types/question'
import { DEFAULT_PARTS_PER_PIECE, type TriviaSession } from '@/types/trivia'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const bank = ALL.flatMap((c) => [1, 2, 3].map((i) => makeQuestion(`${c}-${i}`, c)))

const answer = (playerId: string, categoryId: CategoryId, i: number, correct: boolean) => ({
  playerId,
  categoryId,
  questionId: `${categoryId}-${i}`,
  selectedOptionId: correct ? CORRECT : WRONG,
  isCorrect: correct,
})

const session: TriviaSession = {
  config: {
    players: [
      { id: 'p1', name: 'Ana' },
      { id: 'p2', name: 'Luis' },
    ],
    categoryIds: ALL,
    difficulty: 'basic',
    partsPerPiece: DEFAULT_PARTS_PER_PIECE,
  },
  turnIndex: 3,
  playerIndex: 0,
  phase: 'completed',
  answers: [
    answer('p1', 'climate-science', 1, true),
    answer('p1', 'climate-science', 2, false),
    answer('p2', 'extreme-weather', 1, true),
    answer('p1', 'climate-science', 3, true),
  ],
}

describe('result review: Player → 4 categories → questions', () => {
  it('gives each player the four categories once, in Kit order', () => {
    const review = triviaReview(session, bank, 'p1')
    expect(review.map((c) => c.categoryId)).toEqual(ALL)
  })

  it('puts each question inside its own category, with the player’s answer, the correct one and the key message', () => {
    const [science, weather] = triviaReview(session, bank, 'p1')
    expect(science.piece.state).toBe('complete')
    expect(science.stats).toMatchObject({ correct: 2, answered: 3 })
    // Numbered in the player’s own game (Luis’s turn in between does not count).
    expect(science.questions.map((q) => q.number)).toEqual([1, 2, 3])
    const wrong = science.questions[1]
    expect(wrong).toMatchObject({ isCorrect: false, selected: 'Option B', correct: 'Option A', takeaway: 'Test' })
    // A correct answer is not repeated as "Correct answer".
    expect(science.questions[0].correct).toBeUndefined()
    // Another player's answers never appear here.
    expect(weather.questions).toEqual([])
  })

  it('filters a category to its wrong answers', () => {
    const [science] = triviaReview(session, bank, 'p1')
    expect(filterReview(science.questions, 'all')).toHaveLength(3)
    expect(filterReview(science.questions, 'incorrect').map((q) => q.number)).toEqual([2])
  })
})
