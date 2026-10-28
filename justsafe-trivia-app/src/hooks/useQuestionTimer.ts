import { useLayoutEffect, useRef, useState } from 'react'
import {
  openClock,
  pauseClock,
  remainingMs,
  resumeClock,
  secondsOnClock,
  type QuestionClock,
} from '@/core/questionClock'

export type Countdown = {
  setPaused: (paused: boolean) => void
  // Stops it for good: nothing is called afterwards (the question changed or closed).
  dispose: () => void
}

// One question's countdown on this device: tells each new whole second, then the time
// out once at zero. Woken only when the shown second changes, never while paused. After
// the time out or dispose(), no callback is ever called again, so a late timer cannot
// touch the next question.
export function createCountdown({
  seconds,
  paused,
  onSecond,
  onTimeout,
}: {
  seconds: number
  paused: boolean
  onSecond: (seconds: number) => void
  onTimeout: () => void
}): Countdown {
  let clock: QuestionClock = openClock(seconds, Date.now(), paused)
  let over = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const schedule = () => {
    clearTimeout(timer)
    if (over || clock.runningSince === null) return
    // Until the shown second changes (e.g. 24.3 s left → wake at 24 s).
    const left = remainingMs(clock, Date.now())
    timer = setTimeout(tick, left % 1000 || 1000)
  }

  const tick = () => {
    if (over) return
    const left = secondsOnClock(clock, Date.now())
    onSecond(left)
    if (left > 0) return schedule()
    over = true
    onTimeout()
  }

  schedule()
  return {
    setPaused(next) {
      if (over) return
      const now = Date.now()
      clock = next ? pauseClock(clock, now) : resumeClock(clock, now)
      schedule()
    },
    dispose() {
      over = true
      clearTimeout(timer)
    },
  }
}

// Identifies the open question (Single Player, One device: the game's state while that
// question is open); null when no question is open.
export type QuestionKey = object | null

export type QuestionTimer = {
  // Called with the game as it is now: a new key or time limit opens a new, full
  // countdown and disposes the previous one at once; `paused` applies to the open one.
  follow: (key: QuestionKey, seconds: number | null, paused: boolean) => void
  dispose: () => void
}

// The countdown of whichever question is open, without React (useQuestionTimer follows the
// game with it; tests drive it directly). The time out is called with the key of the
// question it belongs to, never another.
export function createQuestionTimer({
  onSecond,
  onTimeout,
}: {
  onSecond: (key: object, seconds: number, limit: number) => void
  onTimeout: (key: object) => void
}): QuestionTimer {
  let open: { key: object; seconds: number; paused: boolean; countdown: Countdown } | null = null
  const close = () => {
    open?.countdown.dispose()
    open = null
  }
  return {
    follow(key, seconds, paused) {
      if (open && (open.key !== key || open.seconds !== seconds)) close()
      if (open) {
        if (open.paused === paused) return
        open.paused = paused
        open.countdown.setPaused(paused)
        return
      }
      if (key === null || seconds === null) return
      open = {
        key,
        seconds,
        paused,
        countdown: createCountdown({
          seconds,
          paused,
          onSecond: (left) => onSecond(key, left, seconds),
          onTimeout: () => onTimeout(key),
        }),
      }
    },
    dispose: close,
  }
}

type QuestionTimerOptions = {
  questionKey: QuestionKey
  // Time per question; null: no limit (no countdown at all).
  seconds: number | null
  paused: boolean
  // Called once, when the time runs out on the open question, with its key.
  onTimeout: (key: object) => void
}

// The time left on the open question (Single Player, One device), or null without a limit
// or outside a question. A new question gets a new, full clock.
export function useQuestionTimer({ questionKey, seconds, paused, onTimeout }: QuestionTimerOptions) {
  const [shown, setShown] = useState<{ key: object; limit: number; seconds: number } | null>(null)
  const timer = useRef<QuestionTimer | null>(null)
  const latest = useRef(onTimeout)

  useLayoutEffect(() => {
    latest.current = onTimeout
  })

  useLayoutEffect(() => {
    const current = createQuestionTimer({
      onSecond: (key, left, limit) => setShown({ key, limit, seconds: left }),
      onTimeout: (key) => latest.current(key),
    })
    timer.current = current
    return () => {
      current.dispose()
      timer.current = null
    }
  }, [])

  // Layout effect: a closed question's countdown is disposed as the change is committed,
  // before any of its timers can run.
  useLayoutEffect(() => {
    timer.current?.follow(questionKey, seconds, paused)
  })

  const active = questionKey !== null && seconds !== null
  // Until its first tick, a new question shows its full time.
  const secondsLeft = !active
    ? null
    : shown?.key === questionKey && shown.limit === seconds
      ? shown.seconds
      : seconds
  return { secondsLeft, expired: secondsLeft === 0 }
}
