// Pure validators for raw (untyped) content. Each returns a list of readable
// error messages; an empty list means the content is valid.
import { MAX_OPTIONS, MIN_OPTIONS, type CategoryId, type Difficulty, type ValidationStatus } from '@/types/question'

// Records keyed by the union types, so the compiler keeps these lists in sync with the types.
const CATEGORY_IDS: Record<CategoryId, true> = {
  'climate-science': true,
  'extreme-weather': true,
  'climate-justice': true,
  disinformation: true,
}
const DIFFICULTIES: Record<Difficulty, true> = { basic: true, challenge: true }
const VALIDATION_STATUSES: Record<ValidationStatus, true> = { draft: true, validated: true, mock: true }

type Validator = (value: unknown, where: string) => string[]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function requireStrings(obj: Record<string, unknown>, fields: string[], where: string): string[] {
  return fields
    .filter((field) => !isNonEmptyString(obj[field]))
    .map((field) => `${where}: "${field}" must be a non-empty string`)
}

function requireOneOf(value: unknown, allowed: Record<string, true>, field: string, where: string): string[] {
  return typeof value === 'string' && Object.hasOwn(allowed, value)
    ? []
    : [`${where}: "${field}" must be one of ${Object.keys(allowed).join(', ')}`]
}

function findDuplicates(values: string[]): string[] {
  return [...new Set(values.filter((v, i) => values.indexOf(v) !== i))]
}

function idOf(value: unknown): string | undefined {
  return isRecord(value) && isNonEmptyString(value.id) ? value.id : undefined
}

export function validateCategory(value: unknown, where: string): string[] {
  if (!isRecord(value)) return [`${where}: must be an object`]
  return [
    ...requireOneOf(value.id, CATEGORY_IDS, 'id', where),
    ...requireStrings(value, ['name', 'resilienceArea', 'description'], where),
  ]
}

export function validateQuestion(value: unknown, where: string): string[] {
  if (!isRecord(value)) return [`${where}: must be an object`]
  const errors = [
    ...requireStrings(value, ['id', 'prompt', 'correctOptionId'], where),
    ...requireOneOf(value.categoryId, CATEGORY_IDS, 'categoryId', where),
    ...requireOneOf(value.difficulty, DIFFICULTIES, 'difficulty', where),
    ...requireOneOf(value.validationStatus, VALIDATION_STATUSES, 'validationStatus', where),
  ]

  const options = value.options
  if (!Array.isArray(options) || options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
    errors.push(`${where}: must have between ${MIN_OPTIONS} and ${MAX_OPTIONS} options`)
  } else {
    options.forEach((option, i) => {
      if (!isRecord(option)) errors.push(`${where}: option ${i + 1} must be an object`)
      else errors.push(...requireStrings(option, ['id', 'text'], `${where} option ${i + 1}`))
    })
    const ids = options.filter(isRecord).map((o) => o.id).filter(isNonEmptyString)
    const texts = options.filter(isRecord).map((o) => o.text).filter(isNonEmptyString)
    if (findDuplicates(ids).length > 0) errors.push(`${where}: option ids must be unique`)
    if (findDuplicates(texts.map((t) => t.trim().toLowerCase())).length > 0) {
      errors.push(`${where}: option texts must be unique`)
    }
    if (isNonEmptyString(value.correctOptionId) && !ids.includes(value.correctOptionId)) {
      errors.push(`${where}: "correctOptionId" does not match any option`)
    }
  }

  if (!isRecord(value.feedback)) {
    errors.push(`${where}: "feedback" must be an object`)
  } else {
    errors.push(
      ...requireStrings(value.feedback, ['explanation', 'takeaway'], `${where} feedback`),
      // Optional, but never empty when given.
      ...(value.feedback.resilienceConnection === undefined
        ? []
        : requireStrings(value.feedback, ['resilienceConnection'], `${where} feedback`)),
    )
  }

  if (value.source !== undefined) {
    if (!isRecord(value.source)) {
      errors.push(`${where}: "source" must be an object`)
    } else {
      errors.push(...requireStrings(value.source, ['label'], `${where} source`))
      if (value.source.url !== undefined && !URL.canParse(String(value.source.url))) {
        errors.push(`${where}: "source.url" must be a valid URL`)
      }
    }
  }

  return errors
}

export function validateElement(value: unknown, where: string): string[] {
  if (!isRecord(value)) return [`${where}: must be an object`]
  const errors = [
    ...requireStrings(value, ['id', 'name', 'represents', 'whyItMatters', 'contribution'], where),
    ...requireOneOf(value.categoryId, CATEGORY_IDS, 'categoryId', where),
    ...requireOneOf(value.validationStatus, VALIDATION_STATUSES, 'validationStatus', where),
  ]
  const threshold = value.unlockAtProgress
  if (typeof threshold !== 'number' || !(threshold > 0 && threshold <= 100)) {
    errors.push(`${where}: "unlockAtProgress" must be a number greater than 0 and at most 100`)
  }
  return errors
}

// A content file: an array of items, unique ids, and (optionally) one category matching the file.
function validateFile(
  value: unknown,
  file: string,
  validateItem: Validator,
  fileCategoryId?: string,
): string[] {
  if (!Array.isArray(value)) return [`${file}: must be an array`]
  const errors = value.flatMap((item, i) => validateItem(item, `${file} › ${idOf(item) ?? `item ${i + 1}`}`))

  if (fileCategoryId !== undefined) {
    value.forEach((item, i) => {
      if (isRecord(item) && item.categoryId !== fileCategoryId) {
        errors.push(`${file} › ${idOf(item) ?? `item ${i + 1}`}: "categoryId" must be "${fileCategoryId}" to match the file`)
      }
    })
  }

  const ids = value.map(idOf).filter((id) => id !== undefined)
  errors.push(...findDuplicates(ids).map((id) => `${file}: duplicate id "${id}"`))
  return errors
}

export function validateCategories(value: unknown): string[] {
  return validateFile(value, 'categories.json', validateCategory)
}

export function validateQuestionFile(value: unknown, fileCategoryId: string): string[] {
  return validateFile(value, `questions/${fileCategoryId}.json`, validateQuestion, fileCategoryId)
}

export function validateElementFile(value: unknown, fileCategoryId: string): string[] {
  return validateFile(value, `resilience-kit/${fileCategoryId}.json`, validateElement, fileCategoryId)
}

// All content files, keyed by the category id taken from each file name.
export interface RawDataset {
  categories: unknown
  questions: Record<string, unknown>
  elements: Record<string, unknown>
}

// Whole-dataset checks: every file valid, categories defined, ids unique across files,
// and no kit elements without questions. Questions need no kit elements (2026-11-30):
// Trivia and the Quiz derive the Resilience Kit from the answers.
export function validateDataset(dataset: RawDataset): string[] {
  const errors = [
    ...validateCategories(dataset.categories),
    ...Object.entries(dataset.questions).flatMap(([id, file]) => validateQuestionFile(file, id)),
    ...Object.entries(dataset.elements).flatMap(([id, file]) => validateElementFile(file, id)),
  ]

  const definedIds = Array.isArray(dataset.categories) ? dataset.categories.map(idOf) : []
  const contentIds = new Set([...Object.keys(dataset.questions), ...Object.keys(dataset.elements)])
  for (const id of contentIds) {
    if (!definedIds.includes(id)) errors.push(`Category "${id}" has content but is not in categories.json`)
    if (!(id in dataset.questions)) errors.push(`Category "${id}" has kit elements but no questions`)
  }

  for (const [kind, files] of [
    ['question', dataset.questions],
    ['kit element', dataset.elements],
  ] as const) {
    const ids = Object.values(files).flatMap((file) => (Array.isArray(file) ? file.map(idOf) : []))
    errors.push(
      ...findDuplicates(ids.filter((id) => id !== undefined)).map(
        (id) => `Duplicate ${kind} id "${id}" across files`,
      ),
    )
  }

  return errors
}
