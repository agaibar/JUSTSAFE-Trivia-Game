// The time to answer a question on this device (Single Player, One device). Pure: the
// current time is always passed in. Like the server's deadline, the clock lives outside
// the game session: the rules only learn that the time ran out (the TIMEOUT action).
//
// A clock can be paused (a dialog over the game, the page hidden; never for reading
// aloud, PO 2026-11-08): pausing banks the time already used, so nothing is lost or gained however long
// the pause lasts. Multiplayer never uses it: the server's clock decides there.

export type QuestionClock = {
  // Time left when the clock last started or paused.
  remainingMs: number
  // When it last started; null while paused.
  runningSince: number | null
}

export function openClock(seconds: number, now: number, paused = false): QuestionClock {
  return { remainingMs: seconds * 1000, runningSince: paused ? null : now }
}

export function remainingMs(clock: QuestionClock, now: number): number {
  const used = clock.runningSince === null ? 0 : Math.max(0, now - clock.runningSince)
  return Math.max(0, clock.remainingMs - used)
}

export function pauseClock(clock: QuestionClock, now: number): QuestionClock {
  if (clock.runningSince === null) return clock
  return { remainingMs: remainingMs(clock, now), runningSince: null }
}

export function resumeClock(clock: QuestionClock, now: number): QuestionClock {
  if (clock.runningSince !== null) return clock
  return { ...clock, runningSince: now }
}

// Whole seconds left, as shown: "1 second left" until the time is really up.
export function secondsOnClock(clock: QuestionClock, now: number): number {
  return Math.ceil(remainingMs(clock, now) / 1000)
}
