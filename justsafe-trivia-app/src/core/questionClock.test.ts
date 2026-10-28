import { describe, expect, it } from 'vitest'
import { openClock, pauseClock, remainingMs, resumeClock, secondsOnClock } from '@/core/questionClock'

const T0 = 1_000_000

describe('the local question clock', () => {
  it('counts down the time per question, never below zero', () => {
    const clock = openClock(30, T0)
    expect(secondsOnClock(clock, T0)).toBe(30)
    expect(secondsOnClock(clock, T0 + 5_200)).toBe(25)
    // "1 second left" until the time is really up.
    expect(secondsOnClock(clock, T0 + 29_100)).toBe(1)
    expect(secondsOnClock(clock, T0 + 30_000)).toBe(0)
    expect(remainingMs(clock, T0 + 99_000)).toBe(0)
  })

  it('a pause keeps the time left, however long it lasts', () => {
    const paused = pauseClock(openClock(30, T0), T0 + 10_000)
    expect(secondsOnClock(paused, T0 + 10_000)).toBe(20)
    expect(secondsOnClock(paused, T0 + 500_000)).toBe(20)
    const resumed = resumeClock(paused, T0 + 500_000)
    expect(secondsOnClock(resumed, T0 + 505_000)).toBe(15)
  })

  it('pausing or resuming twice changes nothing', () => {
    const paused = pauseClock(openClock(30, T0), T0 + 1_000)
    expect(pauseClock(paused, T0 + 9_000)).toBe(paused)
    const running = resumeClock(paused, T0 + 2_000)
    expect(resumeClock(running, T0 + 8_000)).toBe(running)
  })

  it('may open paused (e.g. the question is being read aloud)', () => {
    const clock = openClock(40, T0, true)
    expect(secondsOnClock(clock, T0 + 60_000)).toBe(40)
    expect(secondsOnClock(resumeClock(clock, T0 + 60_000), T0 + 61_000)).toBe(39)
  })
})
