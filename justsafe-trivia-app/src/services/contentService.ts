// The only module that knows where content lives. Async so that bundled JSON
// can later be replaced by a backend without changing the engine or the UI.
import categoriesData from '@/content/categories.json'
import {
  validateCategories,
  validateElementFile,
  validateQuestionFile,
} from '@/services/contentValidation'
import type { SessionContent } from '@/types/game'
import type { Category, CategoryId, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

type Loader = () => Promise<unknown>

// The question bank: real questions only (src/content/questions), on the development
// server and in a build alike (2026-11-30: the artificial practice questions were removed).
// Replacing the bank never touches game logic.
const bankLoaders = import.meta.glob('../content/questions/*.json', { import: 'default' })

// One JSON file per category, loaded only when a session needs it.
const questionLoaders = byCategory(
  import.meta.glob('../content/questions/*.json', { import: 'default' }),
)
const elementLoaders = byCategory(
  import.meta.glob('../content/resilience-kit/*.json', { import: 'default' }),
)

// "../content/questions/extreme-weather.json" → "extreme-weather"
export function categoryIdFromPath(path: string): string {
  return path.split('/').at(-1)?.replace(/\.json$/, '') ?? path
}

function byCategory(files: Record<string, Loader>): Record<string, Loader> {
  return Object.fromEntries(
    Object.entries(files).map(([path, load]) => [categoryIdFromPath(path), load]),
  )
}

function assertValid(errors: string[]): void {
  if (errors.length > 0) throw new Error(`Invalid content:\n${errors.join('\n')}`)
}

export async function getCategories(): Promise<Category[]> {
  assertValid(validateCategories(categoriesData))
  return categoriesData as Category[]
}

// Categories with questions in the bank in use (How to play's "Available now"). Both games
// derive the Resilience Kit from the answers, so no Kit content is needed (2026-11-30).
export async function getAvailableCategories(): Promise<Category[]> {
  const categories = await getCategories()
  const inBank = new Set(Object.keys(bankLoaders).map(categoryIdFromPath))
  return categories.filter((c) => inBank.has(c.id))
}

type ContentItem = { id: string; validationStatus: string }

// Loads, validates and flattens every file of the bank. Artificial ('mock') questions are
// refused: they belong to tests only.
async function loadAll<T extends ContentItem>(
  loaders: Record<string, Loader>,
  validate: (data: unknown, categoryId: string) => string[],
): Promise<T[]> {
  const files = await Promise.all(
    Object.entries(loaders).map(async ([path, load]) => {
      const data = await load()
      assertValid(validate(data, categoryIdFromPath(path)))
      const items = data as T[]
      const misplaced = items.filter((i) => i.validationStatus === 'mock')
      if (misplaced.length > 0) {
        throw new Error(`Mock content in the question bank: ${misplaced.map((i) => i.id).join(', ')}`)
      }
      return items
    }),
  )
  return files.flat()
}

// Every question of the active source (Quiz).
export function loadQuestionBank(): Promise<Question[]> {
  return loadAll<Question>(bankLoaders, validateQuestionFile)
}

export async function loadSessionContent(categoryIds: CategoryId[]): Promise<SessionContent> {
  const parts = await Promise.all(categoryIds.map(loadCategoryContent))
  return {
    questions: parts.flatMap((p) => p.questions),
    elements: parts.flatMap((p) => p.elements),
  }
}

async function loadCategoryContent(categoryId: CategoryId): Promise<SessionContent> {
  const loadQuestions = questionLoaders[categoryId]
  const loadElements = elementLoaders[categoryId]
  if (!loadQuestions || !loadElements) {
    throw new Error(`No content available for category "${categoryId}".`)
  }

  const [questions, elements] = await Promise.all([loadQuestions(), loadElements()])
  assertValid([
    ...validateQuestionFile(questions, categoryId),
    ...validateElementFile(elements, categoryId),
  ])
  return { questions: questions as Question[], elements: elements as ResilienceElement[] }
}
