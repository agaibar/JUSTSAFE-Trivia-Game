// Synthetic test data only. Not educational content.
import type { SessionConfig } from '@/types/game'
import type { AnswerOption, CategoryId, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

export const CORRECT = 'opt-a'
export const WRONG = 'opt-b'

export function makeQuestion(id: string, categoryId: CategoryId = 'extreme-weather'): Question {
  return {
    id,
    categoryId,
    difficulty: 'basic',
    prompt: `Test question ${id}`,
    options: [
      { id: 'opt-a', text: 'Option A' },
      { id: 'opt-b', text: 'Option B' },
      { id: 'opt-c', text: 'Option C' },
      { id: 'opt-d', text: 'Option D' },
    ],
    correctOptionId: CORRECT,
    feedback: { explanation: 'Test', takeaway: 'Test', resilienceConnection: 'Test' },
    validationStatus: 'draft',
  }
}

// The same synthetic question with two or three options (A and B are kept, so CORRECT and
// WRONG still apply): for the 2 / 3 / 4 option tests, independent of any content file.
export function makeQuestionWithOptions(
  id: string,
  count: 2 | 3 | 4,
  categoryId: CategoryId = 'extreme-weather',
): Question {
  const question = makeQuestion(id, categoryId)
  const [a, b, c, d] = question.options as [AnswerOption, AnswerOption, AnswerOption, AnswerOption]
  const options: Question['options'] = count === 2 ? [a, b] : count === 3 ? [a, b, c] : [a, b, c, d]
  return { ...question, options }
}

// A True / False question: two options, the second one correct.
export function makeTrueFalseQuestion(id: string, categoryId: CategoryId = 'extreme-weather'): Question {
  return {
    ...makeQuestion(id, categoryId),
    prompt: `True or false: test statement ${id}`,
    options: [
      { id: 'true', text: 'True' },
      { id: 'false', text: 'False' },
    ],
    correctOptionId: 'false',
  }
}

// Long synthetic texts, as the longest of a real bank might be: a long prompt and answers
// of several lines, one with a very long word.
export const LONG_PROMPT =
  'Test prompt that goes on for a long while, as the longest questions of a bank do, with a clause and then another clause, so that it takes three or four lines on a phone and two on a large screen?'
export const LONG_OPTION =
  'Test answer that is long enough to wrap onto two or three lines on a phone, with an extraordinarilylongwordwithoutanyspacesinsideit at the end'

export function makeLongQuestion(id: string, count: 2 | 3 | 4): Question {
  const question = makeQuestionWithOptions(id, count)
  const options = question.options.map((o, i) => ({ ...o, text: `${LONG_OPTION} (${i + 1})` }))
  return { ...question, prompt: LONG_PROMPT, options: options as Question['options'] }
}

export function makeElement(
  id: string,
  unlockAtProgress: number,
  categoryId: CategoryId = 'extreme-weather',
): ResilienceElement {
  return {
    id,
    categoryId,
    name: `Test element ${id}`,
    represents: 'Test',
    whyItMatters: 'Test',
    contribution: 'Test',
    unlockAtProgress,
    validationStatus: 'draft',
  }
}

export function makeConfig(overrides: Partial<SessionConfig> = {}): SessionConfig {
  return { mode: 'quiz', categoryIds: ['extreme-weather'], questionCount: 5, ...overrides }
}
