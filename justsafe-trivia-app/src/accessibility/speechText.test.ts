import { describe, expect, it } from 'vitest'
import {
  explanationSpeech,
  feedbackSpeech,
  learningSpeech,
  questionSpeech,
  rememberSpeech,
  resultSpeech,
  speakable,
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

  it('reads only the number when the game has no fixed length (Trivia)', () => {
    expect(questionSpeech(makeQuestion('q1'), 7, undefined)[0]).toBe('Question 7.')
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

  it('a key message taken from the explanation is not read twice; no connection, no heading', () => {
    const question = makeQuestion('q1')
    question.feedback = {
      takeaway: 'Floods can rise fast.',
      explanation: 'Floods can rise fast. Move to higher ground early.',
    }
    expect(rememberSpeech(question)).toEqual(['Remember: Floods can rise fast.', 'Why: Move to higher ground early.'])
    expect(explanationSpeech(question)).toEqual(rememberSpeech(question))
    // An explanation of one sentence: the key message only.
    question.feedback = { takeaway: 'Floods can rise fast.', explanation: 'Floods can rise fast.' }
    expect(rememberSpeech(question)).toEqual(['Remember: Floods can rise fast.'])
  })

  it('feedback: the correct answer only after a wrong answer, never the player\'s choice', () => {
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
    // After a correct answer the chosen answer is not repeated.
    expect(feedbackSpeech(question, right, 'Correct!')).toEqual([
      'Correct!',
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

  it('learning state: the verdict, then the Kit reward when there is one, then what to learn', () => {
    const question = makeQuestion('q1')
    question.feedback = { takeaway: 'Plan.', explanation: 'Because.', resilienceConnection: 'Adapt.' }
    const right = { questionId: 'q1', selectedOptionId: CORRECT, isCorrect: true }
    // The game-critical information first: the verdict, then the reward, then what to learn.
    const [verdict, ...learning] = feedbackSpeech(question, right, 'Correct!')
    expect(learningSpeech(question, right, 'Correct!', ['Nice!', '1 correct of 2.'])).toEqual([
      verdict,
      'Nice!',
      '1 correct of 2.',
      ...learning,
    ])
    expect(verdict).toBe('Correct!')
    const wrong = { questionId: 'q1', selectedOptionId: WRONG, isCorrect: false }
    expect(learningSpeech(question, wrong, 'Not quite.', ['Reward line.']).slice(0, 3)).toEqual([
      'Not quite.',
      'Reward line.',
      expect.stringMatching(/^The correct answer is/),
    ])
    expect(learningSpeech(question, right, 'Correct!')).toEqual(feedbackSpeech(question, right, 'Correct!'))
  })

  it('learning state without a Kit (Quiz): the connection is read as "In practice"', () => {
    const question = makeQuestion('q1')
    question.feedback = { takeaway: 'Plan.', explanation: 'Because.', resilienceConnection: 'Adapt.' }
    const right = { questionId: 'q1', selectedOptionId: CORRECT, isCorrect: true }
    const lines = learningSpeech(question, right, 'Correct!', [], 'In practice')
    expect(lines).toContain('In practice: Adapt.')
    expect(lines.join(' ')).not.toMatch(/Building resilience|Kit/)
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

describe('speakable (what the speech engine is given)', () => {
  it('says CO2 letter by letter, written either way', () => {
    expect(speakable('Deforestation increases CO2 levels.')).toBe('Deforestation increases C O 2 levels.')
    expect(speakable('CO₂ and CO2, (CO2)')).toBe('C O 2 and C O 2, (C O 2)')
  })

  it('leaves everything else as written', () => {
    for (const text of ['COVID-19 and COP28', 'CO2e emissions', 'a CO2x code', 'co2 in lower case', 'Nothing here.', 'ECO2 brand']) {
      expect(speakable(text)).toBe(text)
    }
  })
})
