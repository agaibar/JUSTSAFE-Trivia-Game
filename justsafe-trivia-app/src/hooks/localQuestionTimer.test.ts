import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SpeechState } from '@/accessibility/speech'
import { TIMED_OUT_ANSWER } from '@/components/trivia/triviaText'
import { triviaReview } from '@/components/trivia/triviaReview'
import { timeShownText } from '@/components/game/timeText'
import { createQuizSession, getCurrentQuizQuestion, getCurrentTurn, quizTransition } from '@/core/quiz/quizEngine'
import { playerScore } from '@/core/quiz/quizProgress'
import type { Random } from '@/core/random'
import { CORRECT, makeQuestion } from '@/core/testFixtures'
import { createTriviaSession, getCurrentPlayer, triviaTransition } from '@/core/trivia/triviaEngine'
import { localTimerPaused, timedQuestion, type LocalGame } from '@/hooks/useLocalQuestionTimer'
import { createQuestionTimer } from '@/hooks/useQuestionTimer'
import type { CategoryId, Question } from '@/types/question'
import type { QuizAction, QuizConfig, QuizSession, TimePerQuestion } from '@/types/quiz'
import type { TriviaAction, TriviaConfig, TriviaSession } from '@/types/trivia'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const BANK: Question[] = ALL.flatMap((categoryId) =>
  Array.from({ length: 6 }, (_, i) => makeQuestion(`${categoryId}-${i + 1}`, categoryId)),
)
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))
// Lands on die face 1 (a category, not "choose") and draws the same way every time.
const random: Random = () => 1.5 / 6

const triviaGame = (n: number, timePerQuestion?: TimePerQuestion): TriviaSession => {
  const config: TriviaConfig = { players: players(n), categoryIds: ALL, difficulty: 'basic', partsPerPiece: 2, timePerQuestion }
  return createTriviaSession(config, BANK)
}
const triviaAct = (s: TriviaSession, action: TriviaAction) => triviaTransition(s, action, BANK, random)

const quizGame = (n: number, timePerQuestion?: TimePerQuestion): QuizSession => {
  const config: QuizConfig = { players: players(n), questionsPerPlayer: 5, categoryIds: ALL, difficulty: 'basic', timePerQuestion }
  return createQuizSession(config, BANK, random)
}
const quizAct = (s: QuizSession, action: QuizAction) => quizTransition(s, action, BANK)

// A local game on this device, wired as App wires it: the game's open question decides
// the countdown (timedQuestion → useQuestionTimer's timer), and the time out reaches the
// game only if it is still at the question that was timed (the session hooks' guard).
function table<G extends LocalGame>(start: G, transition: (game: G, action: { type: string }) => G) {
  let game = start
  let paused = false
  const seen: number[] = []
  const timeOuts: G[] = []
  const follow = () => {
    const timed = timedQuestion(game)
    timer.follow(timed?.game ?? null, timed?.seconds ?? null, paused)
  }
  const timeOut = (timed: G) => {
    timeOuts.push(timed)
    if (game === timed) game = transition(game, { type: 'TIMEOUT' })
    follow()
  }
  const timer = createQuestionTimer({ onSecond: (_key, s) => seen.push(s), onTimeout: (key) => timeOut(key as G) })
  follow()
  return {
    get game() {
      return game
    },
    seen,
    timeOuts,
    timeOut,
    act(action: { type: string } & Record<string, unknown>) {
      game = transition(game, action)
      follow()
    },
    pause(next: boolean) {
      paused = next
      follow()
    },
    // Play again: a new game on the same device.
    newGame(next: G) {
      game = next
      follow()
    },
    leave() {
      timer.dispose()
    },
  }
}

const trivia = (start: TriviaSession) => table(start, (s, a) => triviaAct(s, a as TriviaAction))
const quiz = (start: QuizSession) => table(start, (s, a) => quizAct(s, a as QuizAction))
// Roll, then Continue: the question opens.
const toQuestion = (t: ReturnType<typeof trivia>) => {
  t.act({ type: 'ROLL' })
  t.act({ type: 'CONTINUE' })
  expect(t.game.phase).toBe('question')
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Single Player Trivia with a time per question', () => {
  it('only the open question is timed, and its time out is the learning state', () => {
    const t = trivia(triviaGame(1, 30))
    // The die is never timed.
    vi.advanceTimersByTime(300_000)
    toQuestion(t)
    vi.advanceTimersByTime(29_999)
    expect(t.game.phase).toBe('question')
    vi.advanceTimersByTime(1)
    expect(t.timeOuts).toHaveLength(1)
    expect(t.game.phase).toBe('feedback')
    expect(t.game.answers.at(-1)).toMatchObject({ selectedOptionId: null, isCorrect: false, timedOut: true })
    expect(t.seen.slice(-3)).toEqual([2, 1, 0])
    // Once: the learning state is not timed, and nothing else is called.
    vi.advanceTimersByTime(300_000)
    expect(t.timeOuts).toHaveLength(1)
  })

  it('an answer in time stops the clock at once', () => {
    const t = trivia(triviaGame(1, 30))
    toQuestion(t)
    vi.advanceTimersByTime(20_000)
    t.act({ type: 'ANSWER', optionId: CORRECT })
    vi.advanceTimersByTime(300_000)
    expect(t.timeOuts).toHaveLength(0)
    expect(t.game.answers.at(-1)).toMatchObject({ selectedOptionId: CORRECT, isCorrect: true })
  })

  it('the review says the time ran out instead of an answer', () => {
    const t = trivia(triviaGame(1, 30))
    toQuestion(t)
    vi.advanceTimersByTime(30_000)
    const reviewed = triviaReview(t.game, BANK, 'p1').flatMap((c) => c.questions)
    expect(reviewed).toEqual([expect.objectContaining({ selected: TIMED_OUT_ANSWER, isCorrect: false })])
  })
})

describe('One device Trivia with a time per question', () => {
  it('a time out passes the turn, and the next player gets the full time', () => {
    const t = trivia(triviaGame(2, 40))
    toQuestion(t)
    vi.advanceTimersByTime(40_000)
    expect(t.game.phase).toBe('feedback')
    t.act({ type: 'CONTINUE' })
    expect(getCurrentPlayer(t.game).id).toBe('p2')
    toQuestion(t)
    vi.advanceTimersByTime(39_999)
    expect(t.game.phase).toBe('question')
    vi.advanceTimersByTime(1)
    expect(t.game.answers.map((a) => [a.playerId, a.timedOut])).toEqual([
      ['p1', true],
      ['p2', true],
    ])
    expect(t.timeOuts).toHaveLength(2)
  })
})

describe('Single Player Quiz with a time per question', () => {
  it('a time out is an asked, not correct question; the next question has its full time', () => {
    const q = quiz(quizGame(1, 30))
    const questionId = getCurrentQuizQuestion(q.game, BANK)?.id
    vi.advanceTimersByTime(30_000)
    expect(q.game.phase).toBe('feedback')
    expect(q.game.answers).toEqual([
      expect.objectContaining({
        playerId: 'p1',
        questionId,
        selectedOptionId: null,
        isCorrect: false,
        timedOut: true,
      }),
    ])
    expect(playerScore(q.game, 'p1')).toMatchObject({ answered: 1, correct: 0 })
    // The learning state is not timed.
    vi.advanceTimersByTime(120_000)
    q.act({ type: 'CONTINUE' })
    expect(q.game.phase).toBe('question')
    vi.advanceTimersByTime(29_000)
    q.act({ type: 'ANSWER', optionId: CORRECT })
    vi.advanceTimersByTime(120_000)
    expect(playerScore(q.game, 'p1')).toMatchObject({ answered: 2, correct: 1 })
    expect(q.timeOuts).toHaveLength(1)
  })
})

describe('One device Quiz with a time per question', () => {
  it('each player\'s question gets its own full time', () => {
    const q = quiz(quizGame(2, 50))
    vi.advanceTimersByTime(49_000)
    q.act({ type: 'ANSWER', optionId: CORRECT })
    q.act({ type: 'CONTINUE' })
    expect(getCurrentTurn(q.game).player.id).toBe('p2')
    vi.advanceTimersByTime(49_999)
    expect(q.game.phase).toBe('question')
    vi.advanceTimersByTime(1)
    expect(q.game.answers.map((a) => [a.playerId, a.isCorrect, a.timedOut ?? false])).toEqual([
      ['p1', true, false],
      ['p2', false, true],
    ])
  })
})

describe('No limit', () => {
  it('no countdown at all, in either game (absent or "No limit" chosen)', () => {
    for (const limit of [undefined, null] as const) {
      const t = trivia(triviaGame(1, limit))
      toQuestion(t)
      const q = quiz(quizGame(1, limit))
      expect(timedQuestion(t.game)).toBeNull()
      expect(timedQuestion(q.game)).toBeNull()
      vi.advanceTimersByTime(3_600_000)
      expect([t.game.phase, q.game.phase]).toEqual(['question', 'question'])
      expect(t.seen).toEqual([])
      expect(q.seen).toEqual([])
    }
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('the timer and the pauses', () => {
  it('the paused time is not counted; the question goes on from where it was', () => {
    const q = quiz(quizGame(1, 30))
    vi.advanceTimersByTime(10_000)
    q.pause(true)
    vi.advanceTimersByTime(600_000)
    expect(q.game.phase).toBe('question')
    q.pause(false)
    vi.advanceTimersByTime(19_999)
    expect(q.game.phase).toBe('question')
    vi.advanceTimersByTime(1)
    expect(q.game.phase).toBe('feedback')
  })

  it('a question may open paused (e.g. Menu open as it appears) and waits', () => {
    const t = trivia(triviaGame(1, 30))
    t.act({ type: 'ROLL' })
    t.pause(true)
    t.act({ type: 'CONTINUE' })
    vi.advanceTimersByTime(120_000)
    expect(t.game.phase).toBe('question')
    t.pause(false)
    vi.advanceTimersByTime(30_000)
    expect(t.game.phase).toBe('feedback')
  })

  const idle: SpeechState = { speaking: false, source: null }
  const closed = { gameDialogOpen: false, pageHidden: false, speech: idle }

  it('pauses for the game dialogs, a hidden page and the automatic reading of the question', () => {
    expect(localTimerPaused(closed)).toBe(false)
    expect(localTimerPaused({ ...closed, gameDialogOpen: true })).toBe(true)
    expect(localTimerPaused({ ...closed, pageHidden: true })).toBe(true)
    expect(localTimerPaused({ ...closed, speech: { speaking: true, source: 'question', automatic: true } })).toBe(true)
  })

  it('Listen, or reading anything but the question, does not pause it', () => {
    expect(localTimerPaused({ ...closed, speech: { speaking: true, source: 'question' } })).toBe(false)
    expect(localTimerPaused({ ...closed, speech: { speaking: true, source: 'feedback', automatic: true } })).toBe(false)
  })

  it('while it waits for the reading, the time shown says so', () => {
    expect(timeShownText(30, false)).toBe('30 seconds left')
    expect(timeShownText(30, true)).toBe('30 seconds left · paused while the question is read')
  })
})

describe('a late time out', () => {
  it('never touches a later question, a later turn or another game', () => {
    const q = quiz(quizGame(2, 30))
    const first = q.game
    q.act({ type: 'ANSWER', optionId: CORRECT })
    // Late, after the answer: nothing changes.
    const answered = q.game
    q.timeOut(first)
    expect(q.game).toBe(answered)
    q.act({ type: 'CONTINUE' })
    const second = q.game
    q.timeOut(first)
    expect(q.game).toBe(second)
    expect(q.game.answers).toHaveLength(1)

    // Play again with the same settings: the old game's question is not the new one's,
    // even at the same turn, and the new question has its full time.
    const t = trivia(triviaGame(1, 30))
    toQuestion(t)
    const old = t.game
    vi.advanceTimersByTime(20_000)
    t.newGame(triviaGame(1, 30))
    toQuestion(t)
    expect(t.game.turnIndex).toBe(old.turnIndex)
    t.timeOut(old)
    expect(t.game.phase).toBe('question')
    vi.advanceTimersByTime(29_999)
    expect(t.game.phase).toBe('question')
    vi.advanceTimersByTime(1)
    expect(t.game.phase).toBe('feedback')
  })

  it('leaving the game stops its clock', () => {
    const t = trivia(triviaGame(1, 30))
    toQuestion(t)
    t.leave()
    vi.advanceTimersByTime(300_000)
    expect(t.timeOuts).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('an answer after the time out is not taken', () => {
    const q = quiz(quizGame(1, 30))
    vi.advanceTimersByTime(30_000)
    q.act({ type: 'ANSWER', optionId: CORRECT })
    expect(q.game.answers).toHaveLength(1)
    expect(q.game.answers[0]).toMatchObject({ selectedOptionId: null, timedOut: true })
  })
})
