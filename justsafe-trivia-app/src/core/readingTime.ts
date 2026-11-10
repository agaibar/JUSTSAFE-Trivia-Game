// How long the automatic reading of a text takes, approximately: to judge, with the real
// question bank, whether the time per question leaves enough time to answer after the
// question and its options have been read aloud (MVP_DECISIONS §11; analysis in
// 01_PROJECT_DECISIONS/TECHNICAL_PREPARATION_2026-11.md). It measures the very chunks the
// game reads (speechText.ts), at a reading speed (speech.ts: 0.75, 1, 1.25, 1.5).
//
// Pure and deterministic: the same text gives the same estimate on every device, so a
// future rule may give every player the same reading allowance whatever each device's own
// setting (the server would then use the same formula). Nothing in the game uses it yet.
//
// PROVISIONAL constants: typical synthetic voices at rate 1, to calibrate by timing the
// real voices on the pilots' devices (Android Chrome, iPad Safari) in each language.
import type { Locale } from '@/i18n/locale'

// Words per minute at the voice's normal speed (rate 1).
export const WORDS_PER_MINUTE: Record<Locale, number> = { en: 165, el: 150, sk: 150 }
// The silence between two chunks (each option is one), about the same at every speed.
export const PAUSE_BETWEEN_CHUNKS_SECONDS = 0.3

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

export function estimateReadingSeconds(chunks: string[], rate: number, locale: Locale = 'en'): number {
  const words = chunks.reduce((sum, chunk) => sum + countWords(chunk), 0)
  const speaking = (words / (WORDS_PER_MINUTE[locale] * rate)) * 60
  return speaking + Math.max(0, chunks.length - 1) * PAUSE_BETWEEN_CHUNKS_SECONDS
}

// The value below which `p` (0–100) percent of the values fall (nearest rank).
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const rank = Math.ceil((p / 100) * sorted.length)
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]
}

export type ReadingSummary = {
  count: number
  max: number
  p50: number
  p90: number
  p95: number
  // How many readings last longer than each time limit (seconds).
  over: Record<number, number>
}

export function summarizeReadings(seconds: number[], limits: readonly number[]): ReadingSummary {
  return {
    count: seconds.length,
    max: seconds.length ? Math.max(...seconds) : 0,
    p50: percentile(seconds, 50),
    p90: percentile(seconds, 90),
    p95: percentile(seconds, 95),
    over: Object.fromEntries(limits.map((limit) => [limit, seconds.filter((s) => s > limit).length])),
  }
}
