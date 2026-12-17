import { describe, expect, it } from 'vitest'
import { hasMoreToRead, whyText } from '@/services/feedbackText'
import type { Feedback, Question } from '@/types/question'

describe('whyText', () => {
  it('the explanation without the Remember sentence, wherever it is', () => {
    expect(whyText({ takeaway: 'A is so.', explanation: 'A is so. B follows. C too.' })).toBe('B follows. C too.')
    expect(whyText({ takeaway: 'A is so.', explanation: 'Myth. A is so. B follows.' })).toBe('Myth. B follows.')
    expect(whyText({ takeaway: 'A is so.', explanation: 'B first. A is so.' })).toBe('B first.')
  })

  it('a Remember written apart leaves the explanation whole; a one-sentence explanation leaves nothing', () => {
    expect(whyText({ takeaway: 'Plan ahead.', explanation: 'Because.' })).toBe('Because.')
    expect(whyText({ takeaway: 'A is so.', explanation: 'A is so.' })).toBe('')
  })
})

// Read more is offered only when it adds something to Remember (2026-12-17).
describe('hasMoreToRead', () => {
  const feedback = { takeaway: 'A is so.', explanation: 'A is so.' }
  it('the long explanation, a connection or a source: yes; Remember alone: no', () => {
    expect(hasMoreToRead({ feedback })).toBe(false)
    expect(hasMoreToRead({ feedback: { ...feedback, explanation: 'A is so. B follows.' } })).toBe(true)
    expect(hasMoreToRead({ feedback: { ...feedback, resilienceConnection: 'Plan.' } })).toBe(true)
    expect(hasMoreToRead({ feedback, source: { label: 'Smith (2020). A study.' } })).toBe(true)
  })
})

// Every question of the bank: Remember (the short explanation) and Why (the long one, in
// Read more) together are the whole explanation, word for word, and Why never repeats a
// sentence of Remember — the long explanation continues the short one.
describe('Remember and Why across the question bank', () => {
  const bank = (
    Object.values(import.meta.glob('../content/questions/*.json', { eager: true, import: 'default' })) as Question[][]
  ).flat()
  const words = (text: string) => text.split(/\s+/).filter(Boolean)
  const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).map((s) => s.toLowerCase())

  it('lose nothing of the explanation and never say the same sentence twice', () => {
    expect(bank.length).toBeGreaterThan(0)
    for (const { id, feedback } of bank) {
      const why = whyText(feedback as Feedback)
      expect(why.includes(feedback.takeaway), id).toBe(false)
      expect(words(why).length + words(feedback.takeaway).length, id).toBe(words(feedback.explanation).length)
      const remembered = new Set(sentences(feedback.takeaway))
      expect(sentences(why).some((s) => remembered.has(s)), id).toBe(false)
    }
  })
})
