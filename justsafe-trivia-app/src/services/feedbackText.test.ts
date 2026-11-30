import { describe, expect, it } from 'vitest'
import { whyText } from '@/services/feedbackText'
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

// Every question of the bank: Remember and Why together are the whole explanation, word for
// word, and Why never repeats Remember's sentence.
describe('Remember and Why across the question bank', () => {
  const bank = (
    Object.values(import.meta.glob('../content/questions/*.json', { eager: true, import: 'default' })) as Question[][]
  ).flat()
  const words = (text: string) => text.split(/\s+/).filter(Boolean)

  it('lose nothing of the explanation, never say the same sentence twice, and always leave a Why', () => {
    expect(bank.length).toBeGreaterThan(0)
    for (const { id, feedback } of bank) {
      const why = whyText(feedback as Feedback)
      expect(why, id).not.toBe('')
      expect(why.includes(feedback.takeaway), id).toBe(false)
      expect(words(why).length + words(feedback.takeaway).length, id).toBe(words(feedback.explanation).length)
    }
  })
})
