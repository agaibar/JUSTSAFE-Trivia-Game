import { describe, expect, it } from 'vitest'
import {
  validateCategory,
  validateDataset,
  validateElement,
  validateQuestion,
  validateQuestionFile,
} from '@/services/contentValidation'

// Synthetic raw data only. Not educational content.
function rawQuestion(overrides: Record<string, unknown> = {}) {
  return {
    id: 'q1',
    categoryId: 'extreme-weather',
    difficulty: 'basic',
    prompt: 'Test prompt',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
      { id: 'd', text: 'D' },
    ],
    correctOptionId: 'a',
    feedback: { explanation: 'E', takeaway: 'T', resilienceConnection: 'R' },
    validationStatus: 'draft',
    ...overrides,
  }
}

function rawElement(overrides: Record<string, unknown> = {}) {
  return {
    id: 'e1',
    categoryId: 'extreme-weather',
    name: 'N',
    represents: 'R',
    whyItMatters: 'W',
    contribution: 'C',
    unlockAtProgress: 50,
    validationStatus: 'draft',
    ...overrides,
  }
}

const rawCategory = { id: 'extreme-weather', name: 'N', resilienceArea: 'R', description: 'D' }

describe('validateQuestion', () => {
  it('accepts a valid question', () => {
    expect(validateQuestion(rawQuestion(), 'q')).toEqual([])
  })

  it('accepts a valid optional source', () => {
    const source = { label: 'Source', url: 'https://example.org' }
    expect(validateQuestion(rawQuestion({ source }), 'q')).toEqual([])
  })

  it.each(['id', 'prompt', 'correctOptionId'])('rejects a missing or empty "%s"', (field) => {
    expect(validateQuestion(rawQuestion({ [field]: '' }), 'q')).not.toEqual([])
    expect(validateQuestion(rawQuestion({ [field]: undefined }), 'q')).not.toEqual([])
  })

  it('rejects an empty feedback field', () => {
    const feedback = { explanation: 'E', takeaway: ' ', resilienceConnection: 'R' }
    expect(validateQuestion(rawQuestion({ feedback }), 'q')).toEqual([
      'q feedback: "takeaway" must be a non-empty string',
    ])
  })

  it('rejects unknown category, difficulty or validation status', () => {
    expect(validateQuestion(rawQuestion({ categoryId: 'weather' }), 'q')).toHaveLength(1)
    expect(validateQuestion(rawQuestion({ difficulty: 'hard' }), 'q')).toHaveLength(1)
    expect(validateQuestion(rawQuestion({ validationStatus: 'approved' }), 'q')).toHaveLength(1)
  })

  // Since 2026-11-26 a question has two, three or four options (was: exactly four).
  it('rejects fewer than 2 or more than 4 options', () => {
    const one = rawQuestion().options.slice(0, 1)
    const five = [...rawQuestion().options, { id: 'e', text: 'E' }]
    const message = 'q: must have between 2 and 4 options'
    expect(validateQuestion(rawQuestion({ options: one }), 'q')).toContain(message)
    expect(validateQuestion(rawQuestion({ options: five }), 'q')).toContain(message)
    expect(validateQuestion(rawQuestion({ options: [] }), 'q')).toContain(message)
    expect(validateQuestion(rawQuestion({ options: 'a, b' }), 'q')).toContain(message)
  })

  it('accepts 2, 3 or 4 options', () => {
    for (const count of [2, 3, 4]) {
      expect(validateQuestion(rawQuestion({ options: rawQuestion().options.slice(0, count) }), 'q')).toEqual([])
    }
  })

  it('accepts a True / False question', () => {
    const options = [
      { id: 'true', text: 'True' },
      { id: 'false', text: 'False' },
    ]
    expect(validateQuestion(rawQuestion({ options, correctOptionId: 'false' }), 'q')).toEqual([])
  })

  it('checks every option of a 2 or 3 option question as of a 4 option one', () => {
    const [a, b] = rawQuestion().options
    expect(validateQuestion(rawQuestion({ options: [a, 'b'] }), 'q')).toContain('q: option 2 must be an object')
    expect(validateQuestion(rawQuestion({ options: [a, { id: 'b', text: ' ' }] }), 'q')).toContain(
      'q option 2: "text" must be a non-empty string',
    )
    expect(validateQuestion(rawQuestion({ options: [a, { id: 'a', text: 'B' }] }), 'q')).toContain(
      'q: option ids must be unique',
    )
    expect(validateQuestion(rawQuestion({ options: [a, b, { id: 'c', text: 'b' }] }), 'q')).toContain(
      'q: option texts must be unique',
    )
    expect(validateQuestion(rawQuestion({ options: [a, b], correctOptionId: 'c' }), 'q')).toContain(
      'q: "correctOptionId" does not match any option',
    )
  })

  it('rejects duplicate option ids or texts', () => {
    const [a, b, c] = rawQuestion().options
    expect(validateQuestion(rawQuestion({ options: [a, b, c, { id: 'a', text: 'D' }] }), 'q')).toContain(
      'q: option ids must be unique',
    )
    expect(validateQuestion(rawQuestion({ options: [a, b, c, { id: 'd', text: 'a ' }] }), 'q')).toContain(
      'q: option texts must be unique',
    )
  })

  it('rejects a correctOptionId that matches no option', () => {
    expect(validateQuestion(rawQuestion({ correctOptionId: 'z' }), 'q')).toEqual([
      'q: "correctOptionId" does not match any option',
    ])
  })

  it('rejects an invalid source', () => {
    expect(validateQuestion(rawQuestion({ source: { label: '' } }), 'q')).toHaveLength(1)
    expect(validateQuestion(rawQuestion({ source: { label: 'S', url: 'not a url' } }), 'q')).toHaveLength(1)
  })

  it('rejects a non-object', () => {
    expect(validateQuestion('text', 'q')).toEqual(['q: must be an object'])
  })
})

describe('validateElement', () => {
  it('accepts a valid element', () => {
    expect(validateElement(rawElement(), 'e')).toEqual([])
    expect(validateElement(rawElement({ unlockAtProgress: 100 }), 'e')).toEqual([])
  })

  it.each([0, -10, 101, '50', undefined])('rejects unlockAtProgress %s', (value) => {
    expect(validateElement(rawElement({ unlockAtProgress: value }), 'e')).toHaveLength(1)
  })

  it('rejects empty text fields', () => {
    expect(validateElement(rawElement({ whyItMatters: '' }), 'e')).toHaveLength(1)
  })
})

describe('validateCategory', () => {
  it('accepts a valid category', () => {
    expect(validateCategory(rawCategory, 'c')).toEqual([])
  })

  it('rejects an unknown id or empty resilience area', () => {
    expect(validateCategory({ ...rawCategory, id: 'oceans' }, 'c')).toHaveLength(1)
    expect(validateCategory({ ...rawCategory, resilienceArea: '' }, 'c')).toHaveLength(1)
  })
})

describe('validateQuestionFile', () => {
  it('rejects a file that is not an array', () => {
    expect(validateQuestionFile({}, 'extreme-weather')).toEqual(['questions/extreme-weather.json: must be an array'])
  })

  it('rejects a question whose category does not match the file', () => {
    const errors = validateQuestionFile([rawQuestion({ categoryId: 'climate-science' })], 'extreme-weather')
    expect(errors).toEqual([
      'questions/extreme-weather.json › q1: "categoryId" must be "extreme-weather" to match the file',
    ])
  })

  it('rejects duplicate ids within a file', () => {
    expect(validateQuestionFile([rawQuestion(), rawQuestion()], 'extreme-weather')).toEqual([
      'questions/extreme-weather.json: duplicate id "q1"',
    ])
  })
})

describe('validateDataset', () => {
  const valid = {
    categories: [rawCategory, { ...rawCategory, id: 'climate-science' }],
    questions: { 'extreme-weather': [rawQuestion()] },
    elements: { 'extreme-weather': [rawElement()] },
  }

  it('accepts a valid dataset, including categories without content', () => {
    expect(validateDataset(valid)).toEqual([])
  })

  it('rejects content for a category missing from categories.json', () => {
    const dataset = { ...valid, categories: [{ ...rawCategory, id: 'climate-science' }] }
    expect(validateDataset(dataset)).toContain('Category "extreme-weather" has content but is not in categories.json')
  })

  it('rejects questions without kit elements, and kit elements without questions', () => {
    expect(validateDataset({ ...valid, elements: {} })).toContain(
      'Category "extreme-weather" has questions but no kit elements',
    )
    expect(validateDataset({ ...valid, questions: {} })).toContain(
      'Category "extreme-weather" has kit elements but no questions',
    )
  })

  it('rejects duplicate question ids across files', () => {
    const dataset = {
      categories: valid.categories,
      questions: {
        'extreme-weather': [rawQuestion()],
        'climate-science': [rawQuestion({ categoryId: 'climate-science' })],
      },
      elements: {
        'extreme-weather': [rawElement()],
        'climate-science': [rawElement({ id: 'e2', categoryId: 'climate-science' })],
      },
    }
    expect(validateDataset(dataset)).toEqual(['Duplicate question id "q1" across files'])
  })
})
