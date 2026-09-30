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

// Categories that have both questions and Resilience Kit elements.
export async function getAvailableCategories(): Promise<Category[]> {
  const categories = await getCategories()
  return categories.filter((c) => c.id in questionLoaders && c.id in elementLoaders)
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
