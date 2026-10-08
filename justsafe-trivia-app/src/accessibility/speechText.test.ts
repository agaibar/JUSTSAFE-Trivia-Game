import { describe, expect, it } from 'vitest'
import {
  feedbackSpeech,
  kitUpdateSpeech,
  learningSpeech,
  questionSpeech,
  rememberSpeech,
  resultSpeech,
} from '@/accessibility/speechText'
import { CORRECT, makeElement, makeQuestion, WRONG } from '@/core/testFixtures'
import type { Category } from '@/types/question'

describe('spoken text', () => {
  it('reads the position, the prompt and every option with its letter, in display order', () => {
    expect(questionSpeech(makeQuestion('q1'), 2, 5)).toEqual([
      'Question 2 of 5.',
      'Test question q1',
      'Option A: Option A',
      'Option B: Option B',
      'Option C: Option C',
      'Option D: Option D',
    ])
  })

  it('adds the answering instruction on the first question of a round only', () => {
    const instruction = 'Choose one answer, then press Confirm answer.'
    expect(questionSpeech(makeQuestion('q1'), 1, 5, instruction).at(-1)).toBe(instruction)
    expect(questionSpeech(makeQuestion('q2'), 2, 5, instruction)).not.toContain(instruction)
  })

  it('reads the key message, then the Why explanation', () => {
    const question = makeQuestion('q1')
    question.feedback = { takeaway: 'Plan ahead.', explanation: 'Because.', resilienceConnection: 'x' }
    expect(rememberSpeech(question)).toEqual(['Remember: Plan ahead.', 'Why: Because.'])
  })

  it('feedback: verdict and the correct answer, never the player\'s choice, then learning', () => {
    const question = makeQuestion('q1')
    question.feedback = { takeaway: 'Plan.', explanation: 'Because.', resilienceConnection: 'Adapt.' }
    const wrong = { questionId: 'q1', selectedOptionId: WRONG, isCorrect: false }
    expect(feedbackSpeech(question, wrong, 'Not quite.')).toEqual([
      'Not quite.',
      'The correct answer is Option A: Option A',
      'Remember: Plan.',
      'Why: Because.',
      'Building resilience: Adapt.',
    ])
    const right = { questionId: 'q1', selectedOptionId: CORRECT, isCorrect: true }
    expect(feedbackSpeech(question, right, 'Correct!')).toEqual([
      'Correct!',
      'The answer is Option A: Option A',
      'Remember: Plan.',
      'Why: Because.',
      'Building resilience: Adapt.',
    ])
    expect(feedbackSpeech(question, wrong, 'Not quite.').join(' ')).not.toMatch(/Your answer|Option B/)
  })

  const category: Category = {
    id: 'extreme-weather',
    name: 'Extreme Weather',
    resilienceArea: 'Adaptation Actions',
    description: '',
  }
  const base = { categories: [{ category, progress: 19.6 }] }

  it('learning state: feedback, then the new kit element and the kit status', () => {
    const question = makeQuestion('q1')
    question.feedback = { takeaway: 'Plan.', explanation: 'Because.', resilienceConnection: 'Adapt.' }
    const right = { questionId: 'q1', selectedOptionId: CORRECT, isCorrect: true }
    const element = { ...makeElement('e1', 20), name: 'Heat Plan', whyItMatters: 'It helps.' }
    expect(learningSpeech(question, right, 'Correct!', { newlyUnlocked: [element], collected: 1, total: 3 })).toEqual([
      ...feedbackSpeech(question, right, 'Correct!'),
      'New for your kit: Heat Plan. It helps.',
      'Your Resilience Kit: 1 of 3 collected.',
    ])
  })

  it('kit update: nothing when the kit did not change', () => {
    expect(kitUpdateSpeech({ newlyUnlocked: [], collected: 1, total: 3 })).toEqual([])
    const question = makeQuestion('q1')
    const wrong = { questionId: 'q1', selectedOptionId: WRONG, isCorrect: false }
    const kit = { newlyUnlocked: [], collected: 1, total: 3 }
    expect(learningSpeech(question, wrong, 'Not quite.', kit)).toEqual(
      feedbackSpeech(question, wrong, 'Not quite.'),
    )
  })

  it('result: label, title, progress, count, then collected elements by name only', () => {
    const got = { ...makeElement('e1', 20), name: 'Heat Plan' }
    const input = {
      label: 'Round complete',
      title: 'Your Resilience Kit',
      categories: base.categories,
      total: 3,
      encouragement: 'Play again.',
    }
    expect(resultSpeech({ ...input, collectedElements: [got] })).toEqual([
      'Round complete.',
      'Your Resilience Kit.',
      'Adaptation Actions, Extreme Weather: 20 percent.',
      '1 of 3 collected.',
      'Collected: Heat Plan.',
    ])
    expect(resultSpeech({ ...input, collectedElements: [] }).at(-1)).toBe('Play again.')
  })
})
