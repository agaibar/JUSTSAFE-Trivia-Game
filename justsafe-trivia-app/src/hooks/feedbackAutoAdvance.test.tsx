import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AutoContinueNote from '@/components/game/AutoContinueNote'
import { AFTER_READING_TEXT, continuesInText, STAY_LABEL } from '@/components/game/autoContinueText'
import { createQuizSession, isLastTurn, quizTransition } from '@/core/quiz/quizEngine'
import { FEEDBACK_AUTO_ADVANCE_SECONDS } from '@/core/feedbackTiming'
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

// The game and its automatic continue, wired as App wires them: the learning state to
// continue from decides the countdown, and the continue reaches the game only if it is
// still at that learning state (the session hooks' guard, as for a time out).
function table(start: QuizSession, enabled = true) {
  let game = start
  let stayed: QuizSession | null = null
  let paused = false
  let continued = 0
  const timer = createQuestionTimer({
    onSecond: () => {},
    onTimeout: (key) => {
      if (key !== game) return
      continued++
      game = act(game, 'CONTINUE')
      follow()
    },
  })
  const follow = () => {
    const key = feedbackToContinue(game, { enabled, isLast: isLastTurn, stayed })
    timer.follow(key, key ? FEEDBACK_AUTO_ADVANCE_SECONDS : null, paused)
  }
  follow()
  return {
    get game() {
      return game
    },
    get continued() {
      return continued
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
  it(`goes on by itself ${FEEDBACK_AUTO_ADVANCE_SECONDS} s after the learning state appears, once`, () => {
    const t = table(quiz())
    t.press('ANSWER')
    expect(t.game.phase).toBe('feedback')
    vi.advanceTimersByTime(FEEDBACK_AUTO_ADVANCE_SECONDS * 1000 - 1)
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
    vi.advanceTimersByTime(4_000)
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
    vi.advanceTimersByTime(FEEDBACK_AUTO_ADVANCE_SECONDS * 1000)
    expect(t.continued).toBe(1)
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
    expect(continuesInText(1)).toBe('Continues automatically in 1 second')
    const reading = renderToStaticMarkup(
      <AutoContinueNote autoContinue={{ secondsLeft: 15, waitingForReading: true, onStay: () => {} }} />,
    )
    expect(reading).toContain(AFTER_READING_TEXT)
    // Another player's turn on several devices: seen, but not this device's to stop.
    const watching = renderToStaticMarkup(<AutoContinueNote autoContinue={{ secondsLeft: 9 }} />)
    expect(watching).not.toContain(STAY_LABEL)
  })
})
