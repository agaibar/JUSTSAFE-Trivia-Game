import { describe, expect, it } from 'vitest'
import {
  countWords,
  estimateReadingSeconds,
  PAUSE_BETWEEN_CHUNKS_SECONDS,
  percentile,
  summarizeReadings,
  WORDS_PER_MINUTE,
} from '@/core/readingTime'

describe('reading time', () => {
  it('counts words', () => {
    expect(countWords('  Option A:  Burning fossil fuels ')).toBe(5)
    expect(countWords('')).toBe(0)
  })

  it('words at the voice speed, plus a pause between chunks', () => {
    const words = WORDS_PER_MINUTE.en
    const chunk = Array.from({ length: words }, () => 'word').join(' ')
    // One minute of words at rate 1, and one pause.
    expect(estimateReadingSeconds([chunk, ''], 1)).toBeCloseTo(60 + PAUSE_BETWEEN_CHUNKS_SECONDS)
    // Slower voice: longer; faster: shorter. Pauses do not scale.
    expect(estimateReadingSeconds([chunk], 0.75)).toBeCloseTo(80)
    expect(estimateReadingSeconds([chunk], 1.5)).toBeCloseTo(40)
  })

  it('is the same for the same text: a fair, shared allowance is possible', () => {
    const chunks = ['Question 2.', 'What is the main cause?', 'Option A: one', 'Option B: two']
    expect(estimateReadingSeconds(chunks, 0.75)).toBe(estimateReadingSeconds([...chunks], 0.75))
  })

  it('percentiles and limits', () => {
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
    expect(percentile(values, 50)).toBe(50)
    expect(percentile(values, 90)).toBe(90)
    expect(percentile([], 90)).toBe(0)
    expect(summarizeReadings(values, [30, 60])).toEqual({
      count: 10,
      max: 100,
      p50: 50,
      p90: 90,
      p95: 100,
      over: { 30: 7, 60: 4 },
    })
  })
})
