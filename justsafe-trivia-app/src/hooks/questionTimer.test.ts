import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCountdown, createQuestionTimer } from '@/hooks/useQuestionTimer'

// The countdown behind useQuestionTimer, on fake timers (Date.now follows them).
function countdown(seconds: number, paused = false) {
  const seen: number[] = []
  const onTimeout = vi.fn()
  const handle = createCountdown({ seconds, paused, onSecond: (s) => seen.push(s), onTimeout })
  return { handle, seen, onTimeout }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the question countdown', () => {
  it('tells each second and times out once, at zero', () => {
    const { seen, onTimeout } = countdown(3)
    vi.advanceTimersByTime(2_999)
    expect(seen).toEqual([2, 1])
    expect(onTimeout).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(seen).toEqual([2, 1, 0])
    expect(onTimeout).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(60_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('stands still while paused and goes on from where it was', () => {
    const { handle, seen, onTimeout } = countdown(30)
    vi.advanceTimersByTime(10_500)
    handle.setPaused(true)
    vi.advanceTimersByTime(600_000)
    expect(seen.at(-1)).toBe(20)
    expect(onTimeout).not.toHaveBeenCalled()
    handle.setPaused(false)
    vi.advanceTimersByTime(19_499)
    expect(onTimeout).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('opens paused when asked (e.g. the question is read aloud first)', () => {
    const { handle, onTimeout } = countdown(30, true)
    vi.advanceTimersByTime(120_000)
    expect(onTimeout).not.toHaveBeenCalled()
    handle.setPaused(false)
    vi.advanceTimersByTime(30_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('pausing again, or resuming after the time out, changes nothing', () => {
    const { handle, onTimeout } = countdown(5)
    handle.setPaused(true)
    handle.setPaused(true)
    handle.setPaused(false)
    handle.setPaused(false)
    vi.advanceTimersByTime(5_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
    handle.setPaused(true)
    handle.setPaused(false)
    vi.advanceTimersByTime(60_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('a disposed countdown never calls back (the question changed or was answered)', () => {
    const { handle, seen, onTimeout } = countdown(30)
    vi.advanceTimersByTime(1_000)
    handle.dispose()
    handle.setPaused(true)
    handle.setPaused(false)
    vi.advanceTimersByTime(120_000)
    expect(seen).toEqual([29])
    expect(onTimeout).not.toHaveBeenCalled()
  })

  it('a new question gets its own full time; the old one stays silent', () => {
    const first = countdown(30)
    vi.advanceTimersByTime(25_000)
    first.handle.dispose()
    const second = countdown(30)
    vi.advanceTimersByTime(29_999)
    expect(first.onTimeout).not.toHaveBeenCalled()
    expect(second.onTimeout).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(second.onTimeout).toHaveBeenCalledTimes(1)
    expect(first.onTimeout).not.toHaveBeenCalled()
  })
})

describe('following the open question', () => {
  it('the same question followed again (every render) keeps its clock; a new one starts over', () => {
    const timeOuts: object[] = []
    const timer = createQuestionTimer({ onSecond: () => {}, onTimeout: (key) => timeOuts.push(key) })
    const first = {}
    const second = {}
    timer.follow(first, 30, false)
    vi.advanceTimersByTime(20_000)
    timer.follow(first, 30, false)
    timer.follow(first, 30, true)
    timer.follow(first, 30, true)
    vi.advanceTimersByTime(60_000)
    timer.follow(first, 30, false)
    vi.advanceTimersByTime(9_000)
    timer.follow(second, 30, false)
    vi.advanceTimersByTime(29_999)
    expect(timeOuts).toEqual([])
    vi.advanceTimersByTime(1)
    expect(timeOuts).toEqual([second])
  })

  it('no question, or no limit: nothing runs', () => {
    const onTimeout = vi.fn()
    const timer = createQuestionTimer({ onSecond: () => {}, onTimeout })
    timer.follow({}, 30, false)
    timer.follow(null, 30, false)
    timer.follow({}, null, false)
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(60_000)
    expect(onTimeout).not.toHaveBeenCalled()
  })
})
