import { describe, expect, it } from 'vitest'
import { createSession, selectSessionQuestions, transition } from '@/core/gameEngine'
import {
  categoryIdFromPath,
  getAvailableCategories,
  getCategories,
  loadQuestionBank,
  loadSessionContent,
} from '@/services/contentService'
import { validateDataset } from '@/services/contentValidation'
import type { GameAction, SessionConfig } from '@/types/game'
import { filterQuizPool } from '@/core/quiz/questionPlan'
import type { CategoryId, Question } from '@/types/question'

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

  it('offers every category with questions in the bank (the initial bank: all four)', async () => {
    const ids = (await getAvailableCategories()).map((c) => c.id)
    expect(ids).toEqual(['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'])
  })

  it('loads a category with its questions and its kit elements, all draft (the single-category flow)', async () => {
    const content = await loadSessionContent(['extreme-weather'])
    expect(content.questions.length).toBeGreaterThan(0)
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

// The provisional updated bank (2026-12-17): every playable question of
// docs/justsafe_question_bank_actualizado.xlsx, written by scripts/build_question_bank.py,
// unedited. Provisional; replaced by the definitive bank.
describe('the question bank', () => {
  const bank = (
    Object.values(import.meta.glob('../content/questions/*.json', { eager: true, import: 'default' })) as Question[][]
  ).flat()
  const groups = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'].flatMap((categoryId) =>
    (['basic', 'challenge'] as const).map((difficulty) => ({ categoryId, difficulty })),
  )

  it('has every category and level, every question draft and unique', () => {
    for (const { categoryId, difficulty } of groups) {
      const group = bank.filter((q) => q.categoryId === categoryId && q.difficulty === difficulty)
      expect(group.length, `${categoryId} ${difficulty}`).toBeGreaterThan(0)
    }
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length)
    expect(bank.every((q) => q.validationStatus === 'draft' && /^JS-\d{4}$/.test(q.id))).toBe(true)
  })

  it('filters by category and level without exposing another category or level', () => {
    for (const { categoryId, difficulty } of groups) {
      const config = { categoryIds: [categoryId as CategoryId], difficulty }
      const pool = filterQuizPool(bank, config)
      expect(pool.length, `${categoryId} ${difficulty}`).toBeGreaterThan(0)
      expect(pool.every((q) => q.categoryId === categoryId && q.difficulty === difficulty)).toBe(true)
      const both = filterQuizPool(bank, { ...config, difficulty: 'both' })
      expect(both.every((q) => q.categoryId === categoryId)).toBe(true)
      expect(both.length).toBe(bank.filter((q) => q.categoryId === categoryId).length)
    }
  })

  it('keeps questions with two, three and four answers, none empty, one of them correct', () => {
    expect(new Set(bank.map((q) => q.options.length))).toEqual(new Set([2, 3, 4]))
    for (const q of bank) {
      expect(q.options.every((o) => o.text.trim() !== ''), q.id).toBe(true)
      expect(q.options.filter((o) => o.id === q.correctOptionId), q.id).toHaveLength(1)
    }
  })

  it('shows the short explanation as Remember, the long one after it, and a named source', () => {
    for (const q of bank) {
      expect(q.feedback.explanation.startsWith(q.feedback.takeaway), q.id).toBe(true)
      expect(q.feedback.resilienceConnection, q.id).toBeUndefined()
      expect(q.source?.label, q.id).toBeTruthy()
      // An address is a valid web link; a citation without one is shown as text.
      if (q.source?.url !== undefined) expect(/^https?:\/\//.test(q.source.url) && URL.canParse(q.source.url), q.id).toBe(true)
    }
    // Both kinds are there: with and without a long explanation, with and without an address.
    expect(bank.some((q) => q.feedback.explanation === q.feedback.takeaway)).toBe(true)
    expect(bank.some((q) => q.feedback.explanation !== q.feedback.takeaway)).toBe(true)
    expect(bank.some((q) => q.source && !q.source.url)).toBe(true)
  })

  it('keeps the length limits the bank was written to', () => {
    for (const q of bank) {
      expect(q.prompt.length, q.id).toBeLessThanOrEqual(150)
      expect(Math.max(...q.options.map((o) => o.text.length)), q.id).toBeLessThanOrEqual(100)
      expect(q.feedback.takeaway.length, q.id).toBeLessThanOrEqual(200)
      expect(q.feedback.explanation.length - q.feedback.takeaway.length, q.id).toBeLessThanOrEqual(301)
    }
  })
})

// Only real questions are played (2026-11-30: the artificial practice questions were
// removed); 'mock' questions exist in tests only.
describe('the question bank played', () => {
  it('holds real questions only, on the development server too', async () => {
    const bank = await loadQuestionBank()
    expect(bank.length).toBeGreaterThan(0)
    expect(bank.some((q) => q.validationStatus === 'mock')).toBe(false)
    expect(import.meta.glob('../content-dev/**/*.json')).toEqual({})
  })
})
