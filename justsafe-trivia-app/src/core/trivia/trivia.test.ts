import { describe, expect, it } from 'vitest'
import { drawFirstPlayer, seededRandom, turnOrder, withFirstPlayerDrawn, type Random } from '@/core/random'
import { CORRECT, makeQuestion, WRONG } from '@/core/testFixtures'
import { dieFaces, rollDie } from '@/core/trivia/die'
import { drawTriviaQuestion } from '@/core/trivia/questionDraw'
import {
  checkTriviaAvailability,
  createTriviaSession,
  getCurrentPlayer,
  getKitCompletedBy,
  getNextPlayer,
  getCurrentTriviaQuestion,
  nextPlayerIndex,
  triviaTransition,
} from '@/core/trivia/triviaEngine'
import {
  hasWon,
  isInFinal,
  isKitComplete,
  questionsPlayed,
  triviaCategoryStats,
  triviaKit,
  triviaRewardForLastAnswer,
} from '@/core/trivia/triviaProgress'
import type { CategoryId, Difficulty, Question } from '@/types/question'
import { DEFAULT_PARTS_PER_PIECE, type TriviaAction, type TriviaConfig, type TriviaSession } from '@/types/trivia'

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

function makeConfig(overrides: Partial<TriviaConfig> = {}): TriviaConfig {
  return {
    players: [{ id: 'p1', name: 'Player 1' }],
    categoryIds: ALL,
    difficulty: 'basic',
    partsPerPiece: DEFAULT_PARTS_PER_PIECE,
    ...overrides,
  }
}

// A random source that lands on die face `index` (of 6) on every call; any question
// draw that follows takes the same value.
const face = (index: number): Random => () => (index + 0.5) / 6
const CHOOSE = 4

describe('die', () => {
  it('has six faces: one per category and two "choose" faces', () => {
    const faces = dieFaces(ALL)
    expect(faces).toHaveLength(6)
    expect(faces.filter((f) => f.kind === 'choose')).toHaveLength(2)
    expect(faces.flatMap((f) => (f.kind === 'category' ? [f.categoryId] : []))).toEqual(ALL)
  })

  it('every face can come up, with about the same frequency', () => {
    const faces = dieFaces(ALL)
    const random = seededRandom(42)
    const counts = new Array(6).fill(0)
    for (let i = 0; i < 6000; i++) counts[faces.indexOf(rollDie(faces, random))]++
    for (const count of counts) expect(count).toBeGreaterThan(850)
    for (const count of counts) expect(count).toBeLessThan(1150)
  })

  it('a roll is reproducible with the same random source', () => {
    const faces = dieFaces(ALL)
    const a = seededRandom(7)
    const b = seededRandom(7)
    for (let i = 0; i < 20; i++) expect(rollDie(faces, a)).toEqual(rollDie(faces, b))
  })
})

describe('question draw', () => {
  const bank = makeBank(3)

  it('draws a question of the category and difficulty', () => {
    const id = drawTriviaQuestion(bank, { difficulty: 'challenge' }, 'disinformation', [], seededRandom(1))
    expect(bank.find((q) => q.id === id)).toMatchObject({ categoryId: 'disinformation', difficulty: 'challenge' })
  })

  it('repeats no question until all of the category have been asked, then starts over', () => {
    const random = seededRandom(3)
    const asked: string[] = []
    for (let i = 0; i < 9; i++) {
      asked.push(drawTriviaQuestion(bank, { difficulty: 'basic' }, 'climate-justice', asked, random)!)
    }
    expect(new Set(asked.slice(0, 3)).size).toBe(3)
    expect(new Set(asked.slice(3, 6)).size).toBe(3)
    expect(new Set(asked).size).toBe(3)
  })

  it('has nothing to draw from an empty category', () => {
    const onlyWeather = makeBank(3, ['extreme-weather'])
    expect(drawTriviaQuestion(onlyWeather, { difficulty: 'basic' }, 'climate-science', [], seededRandom(1))).toBe(
      undefined,
    )
  })
})

describe('availability', () => {
  it('needs at least one question in every category for the difficulty', () => {
    expect(checkTriviaAvailability(makeBank(1), makeConfig()).ok).toBe(true)
    const missingOne = makeBank(3, ['climate-science', 'extreme-weather', 'climate-justice'])
    expect(checkTriviaAvailability(missingOne, makeConfig()).ok).toBe(false)
    expect(() => createTriviaSession(makeConfig(), missingOne)).toThrow()
  })
})

describe('trivia session', () => {
  const bank = makeBank(3)
  const act = (s: TriviaSession, action: TriviaAction, random: Random = seededRandom(1)) =>
    triviaTransition(s, action, bank, random)

  it('starts by rolling the die, with an empty Kit', () => {
    const s = createTriviaSession(makeConfig(), bank)
    expect(s.phase).toBe('roll')
    expect(s.turn).toBeUndefined()
    expect(triviaKit(s, 'p1').every((p) => p.state === 'locked' && p.parts === 0)).toBe(true)
  })

  it('shows the die result first and waits for Continue (never automatic)', () => {
    const s = act(createTriviaSession(makeConfig(), bank), { type: 'ROLL' }, face(2))
    expect(s.phase).toBe('rolled')
    expect(s.turn).toEqual({ roll: { kind: 'category', categoryId: 'climate-justice' } })
    expect(getCurrentTriviaQuestion(s, bank)).toBeUndefined()
  })

  it('a category face: Continue leads to a question of that category', () => {
    let s = act(createTriviaSession(makeConfig(), bank), { type: 'ROLL' }, face(2))
    s = act(s, { type: 'CONTINUE' })
    expect(s.phase).toBe('question')
    expect(s.turn).toMatchObject({ roll: { kind: 'category', categoryId: 'climate-justice' }, categoryId: 'climate-justice' })
    expect(getCurrentTriviaQuestion(s, bank)?.categoryId).toBe('climate-justice')
  })

  it('a "choose" face: Continue leads to the choice, then the chosen category', () => {
    let s = act(createTriviaSession(makeConfig(), bank), { type: 'ROLL' }, face(CHOOSE))
    expect(s).toMatchObject({ phase: 'rolled', turn: { roll: { kind: 'choose' } } })
    s = act(s, { type: 'CONTINUE' })
    expect(s.phase).toBe('choose')
    expect(s.turn).toEqual({ roll: { kind: 'choose' } })
    expect(getCurrentTriviaQuestion(s, bank)).toBeUndefined()

    s = act(s, { type: 'CHOOSE_CATEGORY', categoryId: 'disinformation' })
    expect(s.phase).toBe('question')
    expect(s.turn).toMatchObject({ roll: { kind: 'choose' }, categoryId: 'disinformation' })
    expect(getCurrentTriviaQuestion(s, bank)?.categoryId).toBe('disinformation')
  })

  it('ignores actions that do not apply to the current phase', () => {
    const start = createTriviaSession(makeConfig(), bank)
    expect(act(start, { type: 'ANSWER', optionId: CORRECT })).toBe(start)
    expect(act(start, { type: 'CONTINUE' })).toBe(start)
    expect(act(start, { type: 'CHOOSE_CATEGORY', categoryId: 'disinformation' })).toBe(start)

    const rolled = act(start, { type: 'ROLL' }, face(0))
    expect(act(rolled, { type: 'ROLL' })).toBe(rolled)
    expect(act(rolled, { type: 'ANSWER', optionId: CORRECT })).toBe(rolled)
    expect(act(rolled, { type: 'CHOOSE_CATEGORY', categoryId: 'disinformation' })).toBe(rolled)

    const question = act(rolled, { type: 'CONTINUE' }, face(0))
    expect(act(question, { type: 'ROLL' })).toBe(question)
    expect(act(question, { type: 'CONTINUE' })).toBe(question)
    expect(act(question, { type: 'CHOOSE_CATEGORY', categoryId: 'disinformation' })).toBe(question)
    expect(act(question, { type: 'ANSWER', optionId: 'not-an-option' })).toBe(question)

    const feedback = act(question, { type: 'ANSWER', optionId: CORRECT })
    expect(act(feedback, { type: 'ANSWER', optionId: CORRECT })).toBe(feedback)

    const choose = act(act(start, { type: 'ROLL' }, face(CHOOSE)), { type: 'CONTINUE' })
    expect(act(choose, { type: 'CONTINUE' })).toBe(choose)
    expect(act(choose, { type: 'ANSWER', optionId: CORRECT })).toBe(choose)
  })

  it('refuses a category that is not in the game', () => {
    const config = makeConfig({ categoryIds: ['extreme-weather', 'climate-justice'] })
    // 2 categories + 2 "choose" faces: index 2 is a "choose" face.
    let s = triviaTransition(createTriviaSession(config, bank), { type: 'ROLL' }, bank, () => 0.6)
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
    expect(s.phase).toBe('choose')
    expect(triviaTransition(s, { type: 'CHOOSE_CATEGORY', categoryId: 'disinformation' }, bank, seededRandom(1))).toBe(s)
  })

  it('records the answer, then the next turn starts with a new roll', () => {
    let s = act(createTriviaSession(makeConfig(), bank), { type: 'ROLL' }, face(1))
    s = act(s, { type: 'CONTINUE' })
    s = act(s, { type: 'ANSWER', optionId: WRONG })
    expect(s.phase).toBe('feedback')
    expect(s.answers).toEqual([
      expect.objectContaining({ playerId: 'p1', categoryId: 'extreme-weather', selectedOptionId: WRONG, isCorrect: false }),
    ])
    s = act(s, { type: 'CONTINUE' })
    expect(s).toMatchObject({ phase: 'roll', turnIndex: 1, turn: undefined })
    expect(getCurrentPlayer(s).id).toBe('p1')
  })

  it('running out of time is a wrong answer with no option, then its learning state', () => {
    let s = act(createTriviaSession(makeConfig({ timePerQuestion: 30 }), bank), { type: 'ROLL' }, face(1))
    s = act(s, { type: 'CONTINUE' })
    const questionId = s.turn?.questionId
    s = act(s, { type: 'TIMEOUT' })
    expect(s.phase).toBe('feedback')
    expect(s.answers).toEqual([
      {
        playerId: 'p1',
        questionId,
        categoryId: 'extreme-weather',
        selectedOptionId: null,
        isCorrect: false,
        timedOut: true,
      },
    ])
    // A late answer changes nothing: the timeout stands.
    expect(act(s, { type: 'ANSWER', optionId: CORRECT })).toBe(s)
    expect(triviaKit(s, 'p1').every((p) => p.parts === 0)).toBe(true)
  })

  it('running out of time with an option selected confirms it, exactly as Confirm (2026-12-15)', () => {
    let s = act(createTriviaSession(makeConfig({ timePerQuestion: 30 }), bank), { type: 'ROLL' }, face(1))
    s = act(s, { type: 'CONTINUE' })
    for (const optionId of [CORRECT, WRONG]) {
      const timedOut = act(s, { type: 'TIMEOUT', selectedOptionId: optionId })
      expect(timedOut).toEqual(act(s, { type: 'ANSWER', optionId }))
      expect(timedOut.answers.at(-1)?.timedOut).toBeUndefined()
      expect(act(timedOut, { type: 'ANSWER', optionId })).toBe(timedOut)
    }
    expect(act(s, { type: 'TIMEOUT', selectedOptionId: null }).answers.at(-1)?.timedOut).toBe(true)
  })

  it('only an open question can run out of time', () => {
    const start = createTriviaSession(makeConfig(), bank)
    expect(act(start, { type: 'TIMEOUT' })).toBe(start)
    const rolled = act(start, { type: 'ROLL' }, face(CHOOSE))
    expect(act(rolled, { type: 'TIMEOUT' })).toBe(rolled)
    const choose = act(rolled, { type: 'CONTINUE' })
    expect(act(choose, { type: 'TIMEOUT' })).toBe(choose)
    const feedback = act(act(choose, { type: 'CHOOSE_CATEGORY', categoryId: 'disinformation' }), {
      type: 'ANSWER',
      optionId: CORRECT,
    })
    expect(act(feedback, { type: 'TIMEOUT' })).toBe(feedback)
  })
})

describe('trivia Kit', () => {
  const bank = makeBank(3)
  // Plays one turn: roll `faceIndex`, Continue (choosing `chosen` on a "choose" face), answer.
  function turn(s: TriviaSession, faceIndex: number, optionId: string, chosen?: CategoryId): TriviaSession {
    s = triviaTransition(s, { type: 'ROLL' }, bank, face(faceIndex))
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
    if (chosen) s = triviaTransition(s, { type: 'CHOOSE_CATEGORY', categoryId: chosen }, bank, seededRandom(1))
    return triviaTransition(s, { type: 'ANSWER', optionId }, bank, seededRandom(1))
  }
  const next = (s: TriviaSession) => triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
  const piece = (s: TriviaSession, categoryId: CategoryId) => triviaKit(s, 'p1').find((p) => p.categoryId === categoryId)

  it('a correct answer adds a part; two parts complete the piece', () => {
    let s = turn(createTriviaSession(makeConfig(), bank), 0, CORRECT)
    expect(piece(s, 'climate-science')).toMatchObject({ parts: 1, partsPerPiece: 2, state: 'in-progress' })
    expect(triviaRewardForLastAnswer(s, 'p1')).toMatchObject({ kind: 'part', pieceCompleted: false, kitCompleted: false })

    s = turn(next(s), 0, CORRECT)
    expect(piece(s, 'climate-science')).toMatchObject({ parts: 2, state: 'complete' })
    expect(triviaRewardForLastAnswer(s, 'p1')).toMatchObject({ kind: 'part', pieceCompleted: true, kitCompleted: false })
  })

  it('a wrong answer adds nothing and removes nothing', () => {
    let s = turn(createTriviaSession(makeConfig(), bank), 3, CORRECT)
    s = turn(next(s), 3, WRONG)
    expect(piece(s, 'disinformation')).toMatchObject({ parts: 1, state: 'in-progress' })
    expect(triviaRewardForLastAnswer(s, 'p1')).toEqual({ kind: 'none' })
  })

  it('a completed category is still played normally, without extra parts (Normal)', () => {
    let s = createTriviaSession(makeConfig(), bank)
    s = next(turn(s, 2, CORRECT))
    s = next(turn(s, 2, CORRECT))
    s = turn(s, CHOOSE, CORRECT, 'climate-justice')
    expect(s.phase).toBe('feedback')
    expect(piece(s, 'climate-justice')).toMatchObject({ parts: 2, state: 'complete' })
    expect(triviaRewardForLastAnswer(s, 'p1')).toMatchObject({ kind: 'already-complete' })
  })

  it('the four pieces bring the final die; only the final question answered right ends the game', () => {
    let s = createTriviaSession(makeConfig(), bank)
    const plays: [number, string, CategoryId?][] = [
      [0, CORRECT],
      [1, WRONG],
      [1, CORRECT],
      [CHOOSE, CORRECT, 'climate-justice'],
      [0, CORRECT],
      [2, CORRECT],
      [3, CORRECT],
      [3, CORRECT],
      [CHOOSE + 1, CORRECT, 'extreme-weather'],
    ]
    for (const [faceIndex, optionId, chosen] of plays.slice(0, -1)) {
      s = next(turn(s, faceIndex, optionId, chosen))
      expect(s.phase).toBe('roll')
    }
    s = turn(s, ...plays.at(-1)!)
    expect(triviaRewardForLastAnswer(s, 'p1')).toMatchObject({ kind: 'part', pieceCompleted: true, kitCompleted: true })
    expect(isKitComplete(s, 'p1')).toBe(true)
    // The four pieces are not the end: no celebration yet, the game goes on.
    expect(getKitCompletedBy(s)).toBeUndefined()
    expect(hasWon(s, 'p1')).toBe(false)
    s = next(s)
    expect(s.phase).toBe('roll')

    // The final die: categories only (face 4 would be "choose" on the normal die).
    s = triviaTransition(s, { type: 'ROLL' }, bank, face(CHOOSE))
    expect(s.turn).toEqual({ roll: { kind: 'category', categoryId: 'disinformation' }, final: true })
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
    expect(s.phase).toBe('question')
    // Missed: the pieces stay, its learning state as usual, then the final die again.
    s = triviaTransition(s, { type: 'ANSWER', optionId: WRONG }, bank, seededRandom(1))
    expect(s.answers.at(-1)).toMatchObject({ final: true, isCorrect: false })
    expect(triviaRewardForLastAnswer(s, 'p1')).toEqual({ kind: 'final', correct: false })
    expect(isInFinal(s, 'p1')).toBe(true)
    expect(getKitCompletedBy(s)).toBeUndefined()
    s = next(s)
    expect(s.phase).toBe('roll')
    s = turn(s, 0, CORRECT)
    expect(s.turn?.final).toBe(true)
    expect(triviaRewardForLastAnswer(s, 'p1')).toEqual({ kind: 'final', correct: true })
    expect(getKitCompletedBy(s)?.id).toBe('p1')
    expect(hasWon(s, 'p1')).toBe(true)
    // The learning state of the final answer is shown before the game ends.
    expect(s.phase).toBe('feedback')
    s = next(s)
    expect(s.phase).toBe('completed')
    expect(questionsPlayed(s, 'p1')).toBe(11)
    // Per category, in configuration order: Extreme Weather had one wrong answer; the
    // final questions count in their category (Disinformation missed, Climate Science right).
    expect(triviaCategoryStats(s, 'p1')).toEqual([
      { categoryId: 'climate-science', correct: 3, answered: 3 },
      { categoryId: 'extreme-weather', correct: 2, answered: 3 },
      { categoryId: 'climate-justice', correct: 2, answered: 2 },
      { categoryId: 'disinformation', correct: 2, answered: 3 },
    ])
  })

  it('a timed-out final question is a miss: marked final, the pieces stay', () => {
    let s = createTriviaSession(makeConfig({ partsPerPiece: 1 }), bank)
    for (const faceIndex of [0, 1, 2]) s = next(turn(s, faceIndex, CORRECT))
    s = next(turn(s, 3, CORRECT))
    s = triviaTransition(s, { type: 'ROLL' }, bank, face(0))
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
    s = triviaTransition(s, { type: 'TIMEOUT' }, bank, seededRandom(1))
    expect(s.answers.at(-1)).toMatchObject({ final: true, timedOut: true, isCorrect: false })
    expect(isKitComplete(s, 'p1')).toBe(true)
    expect(next(s).phase).toBe('roll')
  })

  it('a whole game with random rolls and answers always completes the Kit', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const random = seededRandom(seed)
      let s = createTriviaSession(makeConfig({ difficulty: 'both' }), makeBank(1))
      let turns = 0
      while (s.phase !== 'completed' && turns < 500) {
        s = triviaTransition(s, { type: 'ROLL' }, makeBank(1), random)
        s = triviaTransition(s, { type: 'CONTINUE' }, makeBank(1), random)
        if (s.phase === 'choose') {
          // Choose the first category whose piece is not complete yet.
          const target = triviaKit(s, 'p1').find((p) => p.state !== 'complete')!.categoryId
          s = triviaTransition(s, { type: 'CHOOSE_CATEGORY', categoryId: target }, makeBank(1), random)
        }
        const optionId = random() < 0.6 ? CORRECT : WRONG
        s = triviaTransition(s, { type: 'ANSWER', optionId }, makeBank(1), random)
        s = triviaTransition(s, { type: 'CONTINUE' }, makeBank(1), random)
        turns++
      }
      expect(s.phase).toBe('completed')
      expect(triviaKit(s, 'p1').every((p) => p.parts === 2)).toBe(true)
      expect(questionsPlayed(s, 'p1')).toBe(turns)
    }
  })
})

describe('One device: turns and independent Kits', () => {
  const bank = makeBank(3)
  const playersOf = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))
  // One question for the current player: roll `faceIndex`, Continue (choosing on a
  // "choose" face), answer. Leaves the session in its learning state.
  function play(s: TriviaSession, faceIndex: number, optionId: string, chosen?: CategoryId): TriviaSession {
    s = triviaTransition(s, { type: 'ROLL' }, bank, face(faceIndex))
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
    if (chosen) s = triviaTransition(s, { type: 'CHOOSE_CATEGORY', categoryId: chosen }, bank, seededRandom(1))
    return triviaTransition(s, { type: 'ANSWER', optionId }, bank, seededRandom(1))
  }
  const next = (s: TriviaSession) => triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
  const who = (s: TriviaSession) => getCurrentPlayer(s).id
  const parts = (s: TriviaSession, playerId: string) => triviaKit(s, playerId).map((p) => p.parts)

  it('never asks a question twice in the game, to any player, until the category runs out', () => {
    const players = playersOf(4)
    let s = createTriviaSession(makeConfig({ players }), bank)
    const asked: string[] = []
    // Every turn a wrong answer on the same category: the turn goes round all four.
    for (let turn = 0; turn < 6; turn++) {
      s = play(s, 0, WRONG)
      asked.push(s.answers.at(-1)!.questionId)
      s = next(s)
    }
    const firstRound = asked.slice(0, 3)
    expect(new Set(firstRound).size).toBe(3) // the 3 basic climate-science questions, once each
    expect(new Set(asked.map((_, i) => s.answers[i].playerId)).size).toBe(4)
    expect(new Set(asked.slice(3)).size).toBe(3) // then they come back, each once more
  })

  it('2 players: a correct answer keeps the turn (the same player rolls again)', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(2) }), bank)
    s = play(s, 0, CORRECT)
    expect(getNextPlayer(s)?.id).toBe('p1')
    s = next(s)
    expect(s).toMatchObject({ phase: 'roll', playerIndex: 0 })
    expect(who(s)).toBe('p1')
  })

  it('several correct answers in a row: still the same player', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(2) }), bank)
    for (const faceIndex of [0, 1, 2]) {
      s = next(play(s, faceIndex, CORRECT))
      expect(who(s)).toBe('p1')
    }
    expect(s.turnIndex).toBe(3)
  })

  it('a wrong answer passes the turn to the next player, who keeps it while right', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(2) }), bank)
    s = play(next(play(s, 0, CORRECT)), 1, WRONG)
    expect(getNextPlayer(s)?.id).toBe('p2')
    s = next(s)
    expect(who(s)).toBe('p2')
    s = play(s, 2, CORRECT)
    expect(getNextPlayer(s)?.id).toBe('p2')
    s = next(s)
    expect(who(s)).toBe('p2')
    s = next(play(s, 3, WRONG))
    expect(who(s)).toBe('p1')
  })

  it('4 players: the order follows setup order and moves only on wrong answers', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(4) }), bank)
    const order: string[] = []
    // p1 right, p1 wrong, p2 wrong, p3 right, p3 right, p3 wrong, p4 wrong, back to p1.
    for (const optionId of [CORRECT, WRONG, WRONG, CORRECT, CORRECT, WRONG, WRONG]) {
      order.push(who(s))
      s = next(play(s, 0, optionId))
    }
    order.push(who(s))
    expect(order).toEqual(['p1', 'p1', 'p2', 'p3', 'p3', 'p3', 'p4', 'p1'])
  })

  it('the player who answers their final question right ends the game at once (no further roll)', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(3) }), bank)
    // p1 answers everything right: eight parts, never losing the turn.
    for (const faceIndex of [0, 0, 1, 1, 2, 2, 3, 3]) s = next(play(s, faceIndex, CORRECT))
    expect(isKitComplete(s, 'p1')).toBe(true)
    // Still p1 (the correct answer kept the turn): the final die.
    expect(who(s)).toBe('p1')
    s = play(s, 1, CORRECT)
    expect(getNextPlayer(s)).toBeUndefined()
    s = next(s)
    expect(s.phase).toBe('completed')
    expect(who(s)).toBe('p1')
    expect(questionsPlayed(s, 'p2')).toBe(0)
  })

  it('a missed final question passes the turn; the others play normally; the final die comes back', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(2) }), bank)
    for (const faceIndex of [0, 0, 1, 1, 2, 2, 3, 3]) s = next(play(s, faceIndex, CORRECT))
    s = play(s, 0, WRONG)
    expect(s.answers.at(-1)?.final).toBe(true)
    expect(getNextPlayer(s)?.id).toBe('p2')
    s = next(s)
    // p2 rolls the normal die ("choose" is still on it) and keeps playing while right.
    s = triviaTransition(s, { type: 'ROLL' }, bank, face(CHOOSE))
    expect(s.turn).toEqual({ roll: { kind: 'choose' } })
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, seededRandom(1))
    s = triviaTransition(s, { type: 'CHOOSE_CATEGORY', categoryId: 'climate-justice' }, bank, seededRandom(1))
    s = next(triviaTransition(s, { type: 'ANSWER', optionId: WRONG }, bank, seededRandom(1)))
    // Back to p1: the four pieces are still there, and the final die again.
    expect(who(s)).toBe('p1')
    expect(parts(s, 'p1')).toEqual([2, 2, 2, 2])
    s = triviaTransition(s, { type: 'ROLL' }, bank, face(CHOOSE))
    expect(s.turn?.final).toBe(true)
  })

  it('the final answer that completes a Kit is known during its learning state (for the celebration)', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(2) }), bank)
    for (const faceIndex of [0, 0, 1, 1, 2, 2, 3, 3]) {
      s = play(s, faceIndex, CORRECT)
      // Not before the final question, the fourth piece included.
      expect(getKitCompletedBy(s)).toBeUndefined()
      s = next(s)
    }
    s = play(s, 3, CORRECT)
    expect(getKitCompletedBy(s)?.id).toBe('p1')
    // The learning state of that last question is still the current screen: its question
    // and answer stay available until the player goes on to the results.
    expect(s.phase).toBe('feedback')
    expect(getCurrentTriviaQuestion(s, bank)?.id).toBe(s.answers.at(-1)?.questionId)
    s = next(s)
    expect(s.phase).toBe('completed')
    expect(getKitCompletedBy(s)).toBeUndefined()
  })

  it('each player has their own Kit: a part goes only to the player who answered', () => {
    let s = createTriviaSession(makeConfig({ players: playersOf(2) }), bank)
    s = play(s, 0, CORRECT) // p1: Climate Science 1/2
    expect(triviaRewardForLastAnswer(s, 'p1')).toMatchObject({ kind: 'part' })
    s = next(play(next(s), 1, WRONG)) // p1 wrong → p2
    s = play(s, 0, CORRECT) // p2: Climate Science 1/2
    s = play(next(s), 0, CORRECT) // p2: Climate Science 2/2
    expect(parts(s, 'p1')).toEqual([1, 0, 0, 0])
    expect(parts(s, 'p2')).toEqual([2, 0, 0, 0])
    // The reward of p2's answer does not touch p1, and p1's last reward is unchanged.
    expect(triviaRewardForLastAnswer(s, 'p2')).toMatchObject({ kind: 'part', pieceCompleted: true })
    expect(triviaRewardForLastAnswer(s, 'p1')).toEqual({ kind: 'none' })
  })

  it('a whole 4-player game with random play ends with one final question answered right', () => {
    const random = seededRandom(11)
    let s = createTriviaSession(makeConfig({ players: playersOf(4), difficulty: 'both' }), makeBank(1))
    for (let turns = 0; s.phase !== 'completed' && turns < 2000; turns++) {
      s = triviaTransition(s, { type: 'ROLL' }, makeBank(1), random)
      s = triviaTransition(s, { type: 'CONTINUE' }, makeBank(1), random)
      if (s.phase === 'choose') {
        const target = triviaKit(s, who(s)).find((p) => p.state !== 'complete')!.categoryId
        s = triviaTransition(s, { type: 'CHOOSE_CATEGORY', categoryId: target }, makeBank(1), random)
      }
      const before = who(s)
      const optionId = random() < 0.5 ? CORRECT : WRONG
      s = triviaTransition(s, { type: 'ANSWER', optionId }, makeBank(1), random)
      s = triviaTransition(s, { type: 'CONTINUE' }, makeBank(1), random)
      if (s.phase !== 'completed') {
        const expected = optionId === CORRECT ? before : `p${(Number(before.slice(1)) % 4) + 1}`
        expect(who(s)).toBe(expected)
      }
    }
    expect(s.phase).toBe('completed')
    expect(['p1', 'p2', 'p3', 'p4'].filter((id) => hasWon(s, id))).toEqual([who(s)])
    expect(isKitComplete(s, who(s))).toBe(true)
  })
})

describe('Trivia: who rolls first', () => {
  const bank = makeBank(2)
  const four = Array.from({ length: 4 }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))

  it('every player may be drawn; one player is never drawn', () => {
    expect([0, 0.3, 0.5, 0.99].map((r) => drawFirstPlayer(4, () => r))).toEqual([0, 1, 2, 3])
    expect(drawFirstPlayer(1, () => 0.99)).toBe(0)
  })

  it('the drawn player rolls first; the players keep their order', () => {
    const config = withFirstPlayerDrawn(makeConfig({ players: four }), () => 0.6)
    const s = createTriviaSession(config, bank)
    expect(s).toMatchObject({ playerIndex: 2, turnIndex: 0, phase: 'roll' })
    expect(getCurrentPlayer(s).id).toBe('p3')
    expect(s.config.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4'])
    // The pre-game screen's turn order is the one the turns follow (a wrong answer passes).
    const played = [s.playerIndex]
    while (played.length < 4) played.push(nextPlayerIndex(played.at(-1)!, 4, false))
    expect(turnOrder(config.players, config.firstPlayerIndex)).toEqual(played.map((i) => config.players[i]))
  })

  it('without a draw the first player starts; a player who is not in the game is refused', () => {
    expect(createTriviaSession(makeConfig({ players: four }), bank).playerIndex).toBe(0)
    expect(() => createTriviaSession(makeConfig({ players: four, firstPlayerIndex: 4 }), bank)).toThrow()
  })
})
