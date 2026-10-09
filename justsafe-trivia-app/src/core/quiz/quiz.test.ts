import { describe, expect, it } from 'vitest'
import { estimateQuizMinutes } from '@/core/quiz/duration'
import { checkQuizAvailability, filterQuizPool, planQuizQuestions } from '@/core/quiz/questionPlan'
import {
  createQuizSession,
  getCurrentQuizQuestion,
  getCurrentTurn,
  getTotalTurns,
  quizTransition,
} from '@/core/quiz/quizEngine'
import { categoryResults, kitPieces, pieceState, playerScore, rewardForLastAnswer } from '@/core/quiz/quizProgress'
import { seededRandom, shuffle } from '@/core/random'
import { CORRECT, makeQuestion, WRONG } from '@/core/testFixtures'
import type { CategoryId, Difficulty, Question } from '@/types/question'
import type { QuizConfig, QuizSession } from '@/types/quiz'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']

// n generated questions per category and difficulty.
function makeBank(n: number, categories = ALL): Question[] {
  return categories.flatMap((categoryId) =>
    (['basic', 'challenge'] as Difficulty[]).flatMap((difficulty) =>
      Array.from({ length: n }, (_, i) => ({
        ...makeQuestion(`${categoryId}-${difficulty}-${i + 1}`, categoryId),
        difficulty,
      })),
    ),
  )
}

function makeConfig(overrides: Partial<QuizConfig> = {}): QuizConfig {
  return {
    players: [{ id: 'p1', name: 'Player 1' }],
    questionsPerPlayer: 5,
    categoryIds: ALL,
    difficulty: 'basic',
    ...overrides,
  }
}

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))
const byId = (bank: Question[]) => new Map(bank.map((q) => [q.id, q]))

describe('random', () => {
  it('is reproducible with a seed and never changes the input', () => {
    const items = [1, 2, 3, 4, 5]
    expect(shuffle(items, seededRandom(7))).toEqual(shuffle(items, seededRandom(7)))
    expect(items).toEqual([1, 2, 3, 4, 5])
    expect([...shuffle(items, seededRandom(7))].sort()).toEqual(items)
  })
})

describe('question pool', () => {
  it('filters by categories and difficulty; "both" keeps Basic and Challenge', () => {
    const bank = makeBank(2)
    expect(filterQuizPool(bank, makeConfig({ categoryIds: ['disinformation'] }))).toHaveLength(2)
    expect(filterQuizPool(bank, makeConfig({ categoryIds: ['disinformation'], difficulty: 'both' }))).toHaveLength(4)
  })
})

describe('availability (shortage rule)', () => {
  it('needs at least one category', () => {
    expect(checkQuizAvailability(makeBank(5), makeConfig({ categoryIds: [] }))).toEqual({
      ok: false,
      reason: 'no-categories',
    })
  })

  it('multiplies demand by the players: they never share a question', () => {
    const bank = makeBank(5)
    const one = makeConfig({ categoryIds: ['extreme-weather'] })
    expect(checkQuizAvailability(bank, one).ok).toBe(true)
    expect(checkQuizAvailability(bank, { ...one, players: players(2) }).ok).toBe(false)
    expect(checkQuizAvailability(bank, { ...one, players: players(2), difficulty: 'both' }).ok).toBe(true)
  })

  it('accepts the remainder only where a category can give every player one extra', () => {
    // 5 questions over 4 categories = 2 + 1 + 1 + 1; 4 players need 8 from one category.
    const bank = makeBank(5)
    expect(checkQuizAvailability(bank, makeConfig({ players: players(4) })).ok).toBe(false)
    expect(checkQuizAvailability(makeBank(8), makeConfig({ players: players(4) })).ok).toBe(true)
  })
})

describe('question plan', () => {
  it('splits evenly; the remainder is the same for every player', () => {
    const bank = makeBank(20)
    const lookup = byId(bank)
    const plan = planQuizQuestions(bank, makeConfig({ questionsPerPlayer: 10, players: players(3) }), seededRandom(1))
    const counts = Object.values(plan).map((ids) =>
      ALL.map((c) => ids.filter((id) => lookup.get(id)?.categoryId === c).length),
    )
    expect(counts[0].reduce((a, b) => a + b)).toBe(10)
    expect([...counts[0]].sort()).toEqual([2, 2, 3, 3])
    expect(counts[1]).toEqual(counts[0])
    expect(counts[2]).toEqual(counts[0])
  })

  it('does not always give the remainder to the same categories', () => {
    const bank = makeBank(20)
    const lookup = byId(bank)
    const favoured = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      const ids = planQuizQuestions(bank, makeConfig(), seededRandom(seed)).p1
      ALL.filter((c) => ids.filter((id) => lookup.get(id)?.categoryId === c).length === 2).forEach((c) =>
        favoured.add(c),
      )
    }
    expect(favoured.size).toBeGreaterThan(1)
  })

  it('gives every player different questions of the chosen difficulty', () => {
    const bank = makeBank(10)
    const lookup = byId(bank)
    const plan = planQuizQuestions(bank, makeConfig({ players: players(4), difficulty: 'challenge' }), seededRandom(3))
    const all = Object.values(plan).flat()
    expect(all).toHaveLength(20)
    expect(new Set(all).size).toBe(20)
    expect(all.every((id) => lookup.get(id)?.difficulty === 'challenge')).toBe(true)
  })

  it('refuses a configuration without enough questions', () => {
    expect(() => planQuizQuestions(makeBank(1), makeConfig(), seededRandom(1))).toThrow()
  })
})

describe('quiz session', () => {
  const bank = makeBank(10)
  const answer = (s: QuizSession, optionId = CORRECT) => quizTransition(s, { type: 'ANSWER', optionId }, bank)
  const next = (s: QuizSession) => quizTransition(s, { type: 'CONTINUE' }, bank)

  it('takes turns round-robin: P1 Q1 → P2 Q1 → P3 Q1 → P1 Q2', () => {
    let s = createQuizSession(makeConfig({ players: players(3) }), bank, seededRandom(5))
    const order: string[] = []
    for (let i = 0; i < 4; i++) {
      const turn = getCurrentTurn(s)
      order.push(`${turn.player.id} Q${turn.questionNumber}`)
      s = next(answer(s))
    }
    expect(order).toEqual(['p1 Q1', 'p2 Q1', 'p3 Q1', 'p1 Q2'])
  })

  it('records the answer for the player whose turn it is', () => {
    let s = createQuizSession(makeConfig({ players: players(2) }), bank, seededRandom(5))
    s = next(answer(s, CORRECT))
    s = answer(s, WRONG)
    expect(s.answers.map((a) => [a.playerId, a.isCorrect])).toEqual([
      ['p1', true],
      ['p2', false],
    ])
    expect(s.answers[1].questionId).toBe(getCurrentQuizQuestion(s, bank)?.id)
  })

  it('ignores actions that do not apply (double tap, unknown option)', () => {
    const s = createQuizSession(makeConfig(), bank, seededRandom(5))
    expect(next(s)).toBe(s)
    expect(answer(s, 'nope')).toBe(s)
    const answered = answer(s)
    expect(answer(answered)).toBe(answered)
  })

  it('completes after every player has answered all their questions', () => {
    let s = createQuizSession(makeConfig({ players: players(2) }), bank, seededRandom(5))
    expect(getTotalTurns(s)).toBe(10)
    for (let i = 0; i < 10; i++) s = next(answer(s))
    expect(s.phase).toBe('completed')
    expect(s.answers).toHaveLength(10)
  })
})

describe('duration estimate', () => {
  it('scales with the total questions, adds time for reading aloud, never below 5 minutes', () => {
    expect(estimateQuizMinutes(20, false)).toEqual({ min: 15, max: 25 })
    expect(estimateQuizMinutes(5, false)).toEqual({ min: 5, max: 5 })
    expect(estimateQuizMinutes(20, true).max).toBeGreaterThan(25)
  })
})

describe('progress, results and the four-piece Resilience Kit (derived from answers)', () => {
  const bank = makeBank(10)
  // 10 questions over 4 categories: 3 + 3 + 2 + 2.
  const config = makeConfig({ questionsPerPlayer: 10 })
  const play = (pick: (q: Question) => string, count = 10) => {
    let s = createQuizSession(config, bank, seededRandom(4))
    for (let i = 0; i < count; i++) {
      const question = getCurrentQuizQuestion(s, bank)!
      s = quizTransition(s, { type: 'ANSWER', optionId: pick(question) }, bank)
      if (i < count - 1) s = quizTransition(s, { type: 'CONTINUE' }, bank)
    }
    return s
  }

  it('counts correct answers of the questions resolved so far', () => {
    let n = 0
    const s = play(() => (n++ === 1 ? WRONG : CORRECT), 3)
    expect(playerScore(s, 'p1')).toEqual({ correct: 2, answered: 3 })
  })

  it('has exactly one piece per selected category, measured on that category’s questions', () => {
    const pieces = kitPieces(play(() => CORRECT, 0), bank, 'p1', ALL)
    expect(pieces.map((p) => p.categoryId)).toEqual(ALL)
    expect(pieces.map((p) => p.total).sort()).toEqual([2, 2, 3, 3])
    expect(pieces.every((p) => p.correct === 0 && p.state === 'locked')).toBe(true)
  })

  it('always has four pieces: unselected categories are "not in this game"', () => {
    const s = createQuizSession(makeConfig({ categoryIds: ['climate-justice', 'disinformation'] }), bank, seededRandom(1))
    const pieces = kitPieces(s, bank, 'p1', ALL)
    expect(pieces.map((p) => [p.categoryId, p.state])).toEqual([
      ['climate-science', 'not-in-game'],
      ['extreme-weather', 'not-in-game'],
      ['climate-justice', 'locked'],
      ['disinformation', 'locked'],
    ])
  })

  it('piece state: 0 correct locked, some in progress, all complete', () => {
    expect(pieceState({ correct: 0, total: 0 })).toBe('not-in-game')
    expect(pieceState({ correct: 0, total: 3 })).toBe('locked')
    expect(pieceState({ correct: 1, total: 3 })).toBe('in-progress')
    expect(pieceState({ correct: 2, total: 3 })).toBe('in-progress')
    expect(pieceState({ correct: 3, total: 3 })).toBe('complete')
    expect(pieceState({ correct: 1, total: 1 })).toBe('complete')
  })

  it('all correct completes every piece; results always match their category', () => {
    const s = play(() => CORRECT)
    const results = categoryResults(s, bank, 'p1')
    expect(results.every((r) => r.correct === r.total)).toBe(true)
    expect(kitPieces(s, bank, 'p1', ALL).every((p) => p.state === 'complete')).toBe(true)
    // Disinformation answered wrong, everything else right.
    const mixed = play((q) => (q.categoryId === 'disinformation' ? WRONG : CORRECT))
    const di = kitPieces(mixed, bank, 'p1', ALL).find((p) => p.categoryId === 'disinformation')!
    expect(di).toMatchObject({ correct: 0, state: 'locked' })
  })

  it('rewards only a correct answer, with the piece of the answered category', () => {
    const right = play(() => CORRECT, 1)
    const reward = rewardForLastAnswer(right, bank, 'p1')
    expect(reward?.categoryId).toBe(right.answers[0].categoryId)
    expect(reward?.correct).toBe(1)
    expect(rewardForLastAnswer(play(() => WRONG, 1), bank, 'p1')).toBeUndefined()
  })

  it('in-game reward counts only the questions already seen; complete only when none is left', () => {
    // Follow one category with 3 planned questions through the whole game.
    const full = play(() => CORRECT)
    const target = categoryResults(full, bank, 'p1').find((r) => r.total === 3)!.categoryId
    const progress: string[] = []
    for (let n = 1; n <= 10; n++) {
      const s = play(() => CORRECT, n)
      if (s.answers.at(-1)?.categoryId !== target) continue
      const r = rewardForLastAnswer(s, bank, 'p1')!
      progress.push(`${r.correct}/${r.total} ${r.state}`)
    }
    // Never "1/3" on the first question of the category: the future total stays hidden.
    expect(progress).toEqual(['1/1 in-progress', '2/2 in-progress', '3/3 complete'])
  })

  it('in-game reward after an earlier wrong answer in the category: 1 of 2, not complete', () => {
    const full = play(() => CORRECT)
    const target = categoryResults(full, bank, 'p1').find((r) => r.total === 2)!.categoryId
    // Wrong on the category's first question, right on its second.
    const pick = () => {
      let seen = 0
      return (q: Question) => (q.categoryId === target && seen++ === 0 ? WRONG : CORRECT)
    }
    for (let n = 1; n <= 10; n++) {
      const s = play(pick(), n)
      const inTarget = s.answers.filter((a) => a.categoryId === target)
      if (s.answers.at(-1)?.categoryId !== target || inTarget.length !== 2) continue
      expect(rewardForLastAnswer(s, bank, 'p1')).toMatchObject({ correct: 1, total: 2, state: 'in-progress' })
      return
    }
    throw new Error('the second question of the category was never reached')
  })
})
