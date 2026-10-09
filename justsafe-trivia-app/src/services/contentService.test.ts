import { describe, expect, it } from 'vitest'
import { createSession, selectSessionQuestions, transition } from '@/core/gameEngine'
import {
  categoryIdFromPath,
  getAvailableCategories,
  getCategories,
  isDevelopmentContent,
  loadQuestionBank,
  loadSessionContent,
} from '@/services/contentService'
import { validateDataset, validateQuestionFile } from '@/services/contentValidation'
import type { GameAction, SessionConfig } from '@/types/game'

function byCategory(files: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(files).map(([path, data]) => [categoryIdFromPath(path), data]))
}

// Every real content file, so a new or edited file is always checked.
describe('content dataset', () => {
  it('passes all validation rules', () => {
    const errors = validateDataset({
      categories: import.meta.glob('../content/categories.json', { eager: true, import: 'default' })[
        '../content/categories.json'
      ],
      questions: byCategory(import.meta.glob('../content/questions/*.json', { eager: true, import: 'default' })),
      elements: byCategory(import.meta.glob('../content/resilience-kit/*.json', { eager: true, import: 'default' })),
    })
    expect(errors).toEqual([])
  })
})

describe('contentService', () => {
  it('defines all four categories', async () => {
    const ids = (await getCategories()).map((c) => c.id)
    expect(ids).toEqual(['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'])
  })

  it('offers only categories with content (Extreme Weather in the MVP)', async () => {
    const ids = (await getAvailableCategories()).map((c) => c.id)
    expect(ids).toEqual(['extreme-weather'])
  })

  it('loads the MVP slice: 5 questions and 3 kit elements, all draft', async () => {
    const content = await loadSessionContent(['extreme-weather'])
    expect(content.questions).toHaveLength(5)
    expect(content.elements).toHaveLength(3)
    expect([...content.questions, ...content.elements].every((c) => c.validationStatus === 'draft')).toBe(true)
  })

  it('rejects a category without content', async () => {
    await expect(loadSessionContent(['climate-science'])).rejects.toThrow(
      'No content available for category "climate-science".',
    )
  })
})

describe('full loop on real content', () => {
  it('completes a 5-question Extreme Weather session with the full kit', async () => {
    const config: SessionConfig = { mode: 'quiz', categoryIds: ['extreme-weather'], questionCount: 5 }
    const content = await loadSessionContent(config.categoryIds)
    let session = createSession(config, selectSessionQuestions(content.questions, config))

    for (const questionId of session.questionIds) {
      const question = content.questions.find((q) => q.id === questionId)!
      const actions: GameAction[] = [
        { type: 'ANSWER', optionId: question.correctOptionId },
        { type: 'CONTINUE' },
        { type: 'CONTINUE' },
      ]
      session = actions.reduce((s, a) => transition(s, a, content), session)
    }

    expect(session.phase).toBe('completed')
    expect(session.unlockedElementIds).toEqual(['ew-kit-01', 'ew-kit-02', 'ew-kit-03'])
  })
})

// Development / mock content (src/content-dev): valid, complete and never mixed with real content.
describe('development mock content', () => {
  it('passes the same validation as real questions', () => {
    const files = byCategory(import.meta.glob('../content-dev/questions/*.json', { eager: true, import: 'default' }))
    expect(Object.entries(files).flatMap(([id, file]) => validateQuestionFile(file, id))).toEqual([])
  })

  it('is the question bank in development: 40 mock questions, 5 per category and difficulty', async () => {
    expect(isDevelopmentContent).toBe(true)
    const bank = await loadQuestionBank()
    expect(bank).toHaveLength(40)
    expect(bank.every((q) => q.validationStatus === 'mock')).toBe(true)
    for (const categoryId of ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']) {
      for (const difficulty of ['basic', 'challenge']) {
        expect(bank.filter((q) => q.categoryId === categoryId && q.difficulty === difficulty)).toHaveLength(5)
      }
    }
    expect(new Set(bank.map((q) => q.correctOptionId))).toEqual(new Set(['a', 'b', 'c', 'd']))
  })

  it('never appears in the real content', () => {
    const real = Object.values(import.meta.glob('../content/questions/*.json', { eager: true, import: 'default' }))
    expect((real as { validationStatus: string }[][]).flat().some((q) => q.validationStatus === 'mock')).toBe(false)
  })
})
