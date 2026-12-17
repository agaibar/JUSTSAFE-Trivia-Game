import { describe, expect, it } from 'vitest'
import { estimateQuizMinutes } from '@/core/quiz/duration'
import { checkQuizAvailability, filterQuizPool, planQuizQuestions } from '@/core/quiz/questionPlan'
import {
  createQuizSession,
  getCurrentQuizQuestion,
  getCurrentTurn,
  getNextTurn,
  getTotalTurns,
  quizTransition,
} from '@/core/quiz/quizEngine'
import { categoryResults, kitPieces, pieceState, playerScore, rewardForLastAnswer } from '@/core/quiz/quizProgress'
import { drawPlayerColors, seededRandom, shuffle, turnOrder, withFirstPlayerDrawn } from '@/core/random'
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

const playersOf = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))
const byId = (bank: Question[]) => new Map(bank.map((q) => [q.id, q]))

describe('random', () => {
  it('is reproducible with a seed and never changes the input', () => {
    const items = [1, 2, 3, 4, 5]
    expect(shuffle(items, seededRandom(7))).toEqual(shuffle(items, seededRandom(7)))
    expect(items).toEqual([1, 2, 3, 4, 5])
    expect([...shuffle(items, seededRandom(7))].sort()).toEqual(items)
  })

  it("draws a different identity colour for each player, none for one player", () => {
    for (let seed = 0; seed < 20; seed++) {
      const four = drawPlayerColors(4, seededRandom(seed))
      expect(new Set(four).size).toBe(4)
      expect([...four].sort()).toEqual(['blue', 'green', 'pink', 'purple'])
      const two = drawPlayerColors(2, seededRandom(seed))
      expect(two).toHaveLength(2)
      expect(two[0]).not.toBe(two[1])
    }
    expect(drawPlayerColors(1, seededRandom(1))).toEqual([undefined])
  })
})

describe('question pool', () => {
  it('filters by categories and difficulty; "both" keeps Basic and Challenge', () => {
    const bank = makeBank(2)
    expect(filterQuizPool(bank, makeConfig({ categoryIds: ['disinformation'] }))).toHaveLength(2)
    expect(filterQuizPool(bank, makeConfig({ categoryIds: ['disinformation'], difficulty: 'both' }))).toHaveLength(4)
  })
})

describe('availability', () => {
  it('needs at least one category', () => {
    expect(checkQuizAvailability(makeBank(5), makeConfig({ categoryIds: [] }))).toEqual({
      ok: false,
      reason: 'no-categories',
    })
  })

  it('never blocks a game because of the number of questions (they repeat when needed)', () => {
    const bank = makeBank(5)
    for (const players of [1, 2, 3, 4]) {
      for (const questionsPerPlayer of [5, 10, 15] as const) {
        const config = makeConfig({ players: playersOf(players), questionsPerPlayer, categoryIds: ['extreme-weather'] })
        expect(checkQuizAvailability(bank, config).ok).toBe(true)
      }
    }
  })

  it('only refuses a selected category that has no question at all', () => {
    const onlyWeather = makeBank(5, ['extreme-weather'])
    expect(checkQuizAvailability(onlyWeather, makeConfig({ categoryIds: ['climate-science'] }))).toEqual({
      ok: false,
      reason: 'not-enough-questions',
    })
  })
})

describe('question plan', () => {
  it('splits evenly; the remainder is the same for every player', () => {
    const bank = makeBank(20)
    const lookup = byId(bank)
    const plan = planQuizQuestions(bank, makeConfig({ questionsPerPlayer: 10, players: playersOf(3) }), seededRandom(1))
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

  it('gives every player exactly their questions, of the chosen difficulty', () => {
    const bank = makeBank(10)
    const lookup = byId(bank)
    const plan = planQuizQuestions(bank, makeConfig({ players: playersOf(4), difficulty: 'challenge' }), seededRandom(3))
    expect(Object.values(plan).map((ids) => ids.length)).toEqual([5, 5, 5, 5])
    expect(Object.values(plan).flat().every((id) => lookup.get(id)?.difficulty === 'challenge')).toBe(true)
  })

  it('repeats questions only when needed: none within a player while the pool allows', () => {
    const bank = makeBank(5)
    const enough = planQuizQuestions(bank, makeConfig({ categoryIds: ['disinformation'] }), seededRandom(2)).p1
    expect(new Set(enough).size).toBe(5)
    // 15 questions from 5: each question three times.
    const repeated = planQuizQuestions(
      bank,
      makeConfig({ categoryIds: ['disinformation'], questionsPerPlayer: 15 }),
      seededRandom(2),
    ).p1
    expect(repeated).toHaveLength(15)
    expect(new Set(repeated).size).toBe(5)
  })

  it('never gives two players the same question while the category allows (4 players)', () => {
    const bank = makeBank(20)
    const plan = planQuizQuestions(bank, makeConfig({ questionsPerPlayer: 10, players: playersOf(4) }), seededRandom(4))
    const every = Object.values(plan).flat()
    expect(every).toHaveLength(40)
    expect(new Set(every).size).toBe(40)
  })

  it('a short category comes back only once every question was used (4 players, 5 questions)', () => {
    const bank = makeBank(5)
    const plan = planQuizQuestions(
      bank,
      makeConfig({ categoryIds: ['climate-justice'], players: playersOf(4) }),
      seededRandom(9),
    )
    expect(Object.values(plan).every((ids) => ids.length === 5)).toBe(true)
    const every = Object.values(plan).flat()
    // 20 questions from 5: each one exactly four times in the game.
    expect([...new Set(every)].map((id) => every.filter((x) => x === id).length)).toEqual([4, 4, 4, 4, 4])
  })
})

describe('quiz session', () => {
  const bank = makeBank(10)
  const answer = (s: QuizSession, optionId = CORRECT) => quizTransition(s, { type: 'ANSWER', optionId }, bank)
  const next = (s: QuizSession) => quizTransition(s, { type: 'CONTINUE' }, bank)

  it('takes turns round-robin: P1 Q1 → P2 Q1 → P3 Q1 → P1 Q2', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(3) }), bank, seededRandom(5))
    const order: string[] = []
    for (let i = 0; i < 4; i++) {
      const turn = getCurrentTurn(s)
      order.push(`${turn.player.id} Q${turn.questionNumber}`)
      s = next(answer(s))
    }
    expect(order).toEqual(['p1 Q1', 'p2 Q1', 'p3 Q1', 'p1 Q2'])
  })

  it('starts with the player drawn to go first, then round-robin in setup order', () => {
    const config = withFirstPlayerDrawn(makeConfig({ players: playersOf(3), questionsPerPlayer: 5 }), () => 0.7)
    let s = createQuizSession(config, bank, seededRandom(5))
    const order: string[] = []
    for (let i = 0; i < getTotalTurns(s); i++) {
      const turn = getCurrentTurn(s)
      order.push(`${turn.player.id} Q${turn.questionNumber}`)
      s = next(answer(s))
    }
    expect(order.slice(0, 4)).toEqual(['p3 Q1', 'p1 Q1', 'p2 Q1', 'p3 Q2'])
    // The pre-game screen's turn order is the real one.
    expect(turnOrder(config.players, config.firstPlayerIndex).map((p) => p.id)).toEqual(['p3', 'p1', 'p2'])
    // Every player answers all their questions; the players keep their order.
    expect(order.filter((t) => t.startsWith('p1'))).toHaveLength(5)
    expect(s.phase).toBe('completed')
    expect(s.config.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p3'])
    expect(() => createQuizSession(makeConfig({ players: playersOf(3), firstPlayerIndex: 3 }), bank, seededRandom(5))).toThrow()
  })

  it('records the answer for the player whose turn it is', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(2) }), bank, seededRandom(5))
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

  it('running out of time with an option selected confirms it, exactly as Confirm (2026-12-15)', () => {
    const s = createQuizSession(makeConfig({ players: playersOf(2), timePerQuestion: 30 }), bank, seededRandom(5))
    for (const optionId of [CORRECT, WRONG]) {
      const timedOut = quizTransition(s, { type: 'TIMEOUT', selectedOptionId: optionId }, bank)
      expect(timedOut).toEqual(answer(s, optionId))
      expect(timedOut.answers.at(-1)?.timedOut).toBeUndefined()
      // Never a second answer: a late Confirm or another time out changes nothing.
      expect(answer(timedOut)).toBe(timedOut)
      expect(quizTransition(timedOut, { type: 'TIMEOUT', selectedOptionId: optionId }, bank)).toBe(timedOut)
    }
    // An option that is not this question's: still a time out.
    expect(quizTransition(s, { type: 'TIMEOUT', selectedOptionId: 'nope' }, bank).answers.at(-1)?.timedOut).toBe(true)
  })

  it('running out of time leaves the question not answered: no option, not correct', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(2), timePerQuestion: 30 }), bank, seededRandom(5))
    const questionId = getCurrentQuizQuestion(s, bank)?.id
    s = quizTransition(s, { type: 'TIMEOUT' }, bank)
    expect(s.phase).toBe('feedback')
    expect(s.answers).toEqual([
      expect.objectContaining({ playerId: 'p1', questionId, selectedOptionId: null, isCorrect: false, timedOut: true }),
    ])
    expect(answer(s)).toBe(s)
    expect(quizTransition(s, { type: 'TIMEOUT' }, bank)).toBe(s)
    expect(playerScore(s, 'p1')).toEqual({ correct: 0, answered: 1 })
    // The game goes on as after any answer.
    expect(getCurrentTurn(next(s)).player.id).toBe('p2')
  })

  it('completes after every player has answered all their questions', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(2) }), bank, seededRandom(5))
    expect(getTotalTurns(s)).toBe(10)
    for (let i = 0; i < 10; i++) s = next(answer(s))
    expect(s.phase).toBe('completed')
    expect(s.answers).toHaveLength(10)
  })
})

describe('One device: several players on the same Quiz', () => {
  const small = makeBank(5)

  it('4 players × 15 questions with a small bank: every player gets all their turns, round-robin', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(4), questionsPerPlayer: 15 }), small, seededRandom(6))
    expect(getTotalTurns(s)).toBe(60)
    const order: string[] = []
    while (s.phase !== 'completed') {
      order.push(getCurrentTurn(s).player.id)
      s = quizTransition(quizTransition(s, { type: 'ANSWER', optionId: CORRECT }, small), { type: 'CONTINUE' }, small)
    }
    expect(order.slice(0, 5)).toEqual(['p1', 'p2', 'p3', 'p4', 'p1'])
    for (const id of ['p1', 'p2', 'p3', 'p4']) expect(order.filter((p) => p === id)).toHaveLength(15)
  })

  it('says who plays next, and nobody after the last turn', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(3), questionsPerPlayer: 5 }), small, seededRandom(6))
    expect(getNextTurn(s)?.player.id).toBe('p2')
    while (getNextTurn(s)) {
      s = quizTransition(quizTransition(s, { type: 'ANSWER', optionId: CORRECT }, small), { type: 'CONTINUE' }, small)
    }
    expect(getCurrentTurn(s)).toMatchObject({ player: { id: 'p3' }, questionNumber: 5 })
  })

  it('keeps each player’s progress and Kit independent', () => {
    let s = createQuizSession(makeConfig({ players: playersOf(2), questionsPerPlayer: 5 }), small, seededRandom(6))
    // p1 always right, p2 always wrong.
    while (s.phase !== 'completed') {
      const optionId = getCurrentTurn(s).player.id === 'p1' ? CORRECT : WRONG
      s = quizTransition(quizTransition(s, { type: 'ANSWER', optionId }, small), { type: 'CONTINUE' }, small)
    }
    expect(playerScore(s, 'p1')).toEqual({ correct: 5, answered: 5 })
    expect(playerScore(s, 'p2')).toEqual({ correct: 0, answered: 5 })
    expect(kitPieces(s, small, 'p1', ALL).every((p) => p.state === 'complete')).toBe(true)
    expect(kitPieces(s, small, 'p2', ALL).every((p) => p.state === 'locked')).toBe(true)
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
