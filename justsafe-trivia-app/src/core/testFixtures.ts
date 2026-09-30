// Synthetic test data only. Not educational content.
import type { SessionConfig } from '@/types/game'
import type { CategoryId, Question } from '@/types/question'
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
