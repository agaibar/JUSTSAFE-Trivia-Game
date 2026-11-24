import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AutoContinueNote from '@/components/game/AutoContinueNote'
import { AFTER_READING_TEXT, continuesInText, GRACE_DETAIL, GRACE_TITLE, STAY_LABEL } from '@/components/game/autoContinueText'
import { createQuizSession, isLastTurn, quizTransition } from '@/core/quiz/quizEngine'
import { FEEDBACK_AUTO_ADVANCE_SECONDS, FEEDBACK_GRACE_SECONDS } from '@/core/feedbackTiming'
import type { Random } from '@/core/random'
import { CORRECT, makeQuestion } from '@/core/testFixtures'
import { feedbackToContinue } from '@/hooks/useFeedbackAutoAdvance'
import { createQuestionTimer } from '@/hooks/useQuestionTimer'
import type { CategoryId, Question } from '@/types/question'
import type { QuizSession } from '@/types/quiz'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const BANK: Question[] = ALL.flatMap((categoryId) =>
  Array.from({ length: 6 }, (_, i) => makeQuestion(`${categoryId}-${i + 1}`, categoryId)),
)
const random: Random = () => 0.3

const quiz = () =>
  createQuizSession(
    { players: [{ id: 'p1', name: 'Ana' }], questionsPerPlayer: 5, categoryIds: ALL, difficulty: 'basic' },
    BANK,
    random,
  )
const act = (s: QuizSession, type: 'CONTINUE' | 'ANSWER') =>
  quizTransition(s, type === 'ANSWER' ? { type, optionId: CORRECT } : { type }, BANK)

// The game and its automatic continue, wired as useFeedbackAutoAdvance wires them: the
// learning state to continue from decides the countdown, which waits for its reading time
// (a countdown of its own, paused as the other); the continue reaches the game only if it
// is still at that learning state (the session hooks' guard, as for a time out).
function table(start: QuizSession, enabled = true) {
  let game = start
  let stayed: QuizSession | null = null
  let graceOver: object | null = null
  let paused = false
  let continued = 0
  let seconds: number | null = null
  const grace = createQuestionTimer({
    onSecond: () => {},
    onTimeout: (key) => {
      graceOver = key
      follow()
    },
  })
  const timer = createQuestionTimer({
    onSecond: (_key, left) => {
      seconds = left
    },
    onTimeout: (key) => {
      if (key !== game) return
      continued++
      game = act(game, 'CONTINUE')
      follow()
    },
  })
  const follow = () => {
    const key = feedbackToContinue(game, { enabled, isLast: isLastTurn, stayed })
    const inGrace = key !== null && graceOver !== key
    grace.follow(inGrace ? key : null, inGrace ? FEEDBACK_GRACE_SECONDS : null, paused)
    timer.follow(key, key ? FEEDBACK_AUTO_ADVANCE_SECONDS : null, paused || inGrace)
  }
  follow()
  return {
    get game() {
      return game
    },
    get continued() {
      return continued
    },
    // The last second the countdown showed (null before its first tick).
    get seconds() {
      return seconds
    },
    press(type: 'CONTINUE' | 'ANSWER') {
      game = act(game, type)
      follow()
    },
    stay() {
      stayed = game
      follow()
    },
    pause(next: boolean) {
      paused = next
      follow()
    },
  }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('the automatic continue after an answer (Single Player, One device)', () => {
  it(`goes on by itself ${FEEDBACK_GRACE_SECONDS} + ${FEEDBACK_AUTO_ADVANCE_SECONDS} s after the learning state appears, once`, () => {
    const t = table(quiz())
    t.press('ANSWER')
    expect(t.game.phase).toBe('feedback')
    vi.advanceTimersByTime((FEEDBACK_GRACE_SECONDS + FEEDBACK_AUTO_ADVANCE_SECONDS) * 1000 - 1)
    expect(t.game.phase).toBe('feedback')
    vi.advanceTimersByTime(1)
    expect(t.game.phase).toBe('question')
    expect(t.continued).toBe(1)
    // The next question has no automatic continue: nothing else happens.
    vi.advanceTimersByTime(60_000)
    expect(t.continued).toBe(1)
  })

  it('Next before the end cancels it: never two continues', () => {
    const t = table(quiz())
    t.press('ANSWER')
    vi.advanceTimersByTime(5_000)
    t.press('CONTINUE')
    const after = t.game
    vi.advanceTimersByTime(60_000)
    expect(t.continued).toBe(0)
    expect(t.game).toBe(after)
  })

  it('waits while paused (reading aloud, a game dialog, a hidden page), then counts the rest', () => {
    const t = table(quiz())
    t.press('ANSWER')
    vi.advanceTimersByTime((FEEDBACK_GRACE_SECONDS + 4) * 1000)
    t.pause(true)
    vi.advanceTimersByTime(60_000)
    expect(t.game.phase).toBe('feedback')
    t.pause(false)
    vi.advanceTimersByTime((FEEDBACK_AUTO_ADVANCE_SECONDS - 4) * 1000)
    expect(t.game.phase).toBe('question')
  })

  it('"Stay on this screen" stops it for that learning state only', () => {
    const t = table(quiz())
    t.press('ANSWER')
    t.stay()
    vi.advanceTimersByTime(60_000)
    expect(t.game.phase).toBe('feedback')
    t.press('CONTINUE')
    t.press('ANSWER')
    vi.advanceTimersByTime((FEEDBACK_GRACE_SECONDS + FEEDBACK_AUTO_ADVANCE_SECONDS) * 1000)
    expect(t.continued).toBe(1)
  })

  it(`counts nothing during the first ${FEEDBACK_GRACE_SECONDS} s (the reading time), then the full countdown`, () => {
    const t = table(quiz())
    t.press('ANSWER')
    vi.advanceTimersByTime(FEEDBACK_GRACE_SECONDS * 1000 - 1)
    expect(t.seconds).toBeNull()
    vi.advanceTimersByTime(1 + 1000)
    expect(t.seconds).toBe(FEEDBACK_AUTO_ADVANCE_SECONDS - 1)
    expect(t.game.phase).toBe('feedback')
  })

  it('Next and "Stay on this screen" work during the reading time', () => {
    const next = table(quiz())
    next.press('ANSWER')
    vi.advanceTimersByTime(2_000)
    next.press('CONTINUE')
    const after = next.game
    vi.advanceTimersByTime(60_000)
    expect(next.continued).toBe(0)
    expect(next.game).toBe(after)
    const stay = table(quiz())
    stay.press('ANSWER')
    vi.advanceTimersByTime(2_000)
    stay.stay()
    vi.advanceTimersByTime(60_000)
    expect(stay.game.phase).toBe('feedback')
    expect(stay.continued).toBe(0)
  })

  it('a game dialog pauses the reading time too', () => {
    const t = table(quiz())
    t.press('ANSWER')
    vi.advanceTimersByTime(2_000)
    t.pause(true)
    vi.advanceTimersByTime(60_000)
    t.pause(false)
    vi.advanceTimersByTime((FEEDBACK_GRACE_SECONDS - 2) * 1000 - 1)
    expect(t.seconds).toBeNull()
    vi.advanceTimersByTime(1 + FEEDBACK_AUTO_ADVANCE_SECONDS * 1000)
    expect(t.game.phase).toBe('question')
  })

  it('never on the last answer (the result is opened by the player), nor with the setting off', () => {
    const last = table(quiz())
    for (let i = 0; i < 4; i++) {
      last.press('ANSWER')
      last.press('CONTINUE')
    }
    last.press('ANSWER')
    expect(isLastTurn(last.game)).toBe(true)
    vi.advanceTimersByTime(60_000)
    expect(last.game.phase).toBe('feedback')
    const off = table(quiz(), false)
    off.press('ANSWER')
    vi.advanceTimersByTime(60_000)
    expect(off.game.phase).toBe('feedback')
  })

  it('says when it continues, or that it waits for the reading, and offers to stay', () => {
    const counting = renderToStaticMarkup(<AutoContinueNote autoContinue={{ secondsLeft: 12, onStay: () => {} }} />)
    expect(counting).toContain(continuesInText(12))
    expect(counting).toContain(`>${STAY_LABEL}</button>`)
    expect(continuesInText(1)).toBe('Continues in 1 second')
    // The reading time: no number (never a stopped timer).
    const grace = renderToStaticMarkup(
      <AutoContinueNote autoContinue={{ secondsLeft: 15, inGrace: true, onStay: () => {} }} />,
    )
    expect(grace).toContain(GRACE_TITLE)
    expect(grace).toContain(GRACE_DETAIL)
    expect(grace).not.toContain(continuesInText(15))
    expect(grace).toContain(`>${STAY_LABEL}</button>`)
    const reading = renderToStaticMarkup(
      <AutoContinueNote autoContinue={{ secondsLeft: 15, waitingForReading: true, onStay: () => {} }} />,
    )
    expect(reading).toContain(AFTER_READING_TEXT)
    // Another player's turn on several devices: seen, but not this device's to stop.
    const watching = renderToStaticMarkup(<AutoContinueNote autoContinue={{ secondsLeft: 9 }} />)
    expect(watching).not.toContain(STAY_LABEL)
  })
})
