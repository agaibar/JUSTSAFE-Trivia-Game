// Content types for questions and categories.
// These describe data only; game rules live in src/core/.

export type CategoryId =
  | 'climate-science'
  | 'extreme-weather'
  | 'climate-justice'
  | 'disinformation'

export interface Category {
  id: CategoryId
  name: string
  resilienceArea: string
  description: string
}

export type Difficulty = 'basic' | 'challenge'

// Seed content stays 'draft' until partner validation (UAEGEAN / UNIZA).
// 'mock' marks artificial test content (test fixtures only): the question bank refuses it.
export type ValidationStatus = 'draft' | 'validated' | 'mock'

export interface AnswerOption {
  id: string
  text: string
}

// A question has two, three or four answers (True/False, Yes/No and the like are two).
export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 4

// Each option's letter follows display order, independent of the option ids in content:
// one per option, up to MAX_OPTIONS. Two options are A and B (also True / False).
export const OPTION_LETTERS: readonly string[] = ['A', 'B', 'C', 'D']

export type AnswerOptions =
  | [AnswerOption, AnswerOption]
  | [AnswerOption, AnswerOption, AnswerOption]
  | [AnswerOption, AnswerOption, AnswerOption, AnswerOption]

// Educational content shown after every answer, correct or not.
// The verdict wording ("Correct!" / "Not quite.") belongs to the interface.
// `takeaway` is the key message ("Remember", on the result); `explanation` the full text
// ("Why", in Read more). The resilience connection is optional (2026-11-30): the question
// bank brings an explanation only, and without one its section is simply not shown.
export interface Feedback {
  explanation: string
  takeaway: string
  resilienceConnection?: string
}

export interface SourceReference {
  label: string
  url?: string
}

export interface Question {
  id: string
  categoryId: CategoryId
  difficulty: Difficulty
  prompt: string
  options: AnswerOptions
  correctOptionId: string
  feedback: Feedback
  source?: SourceReference
  validationStatus: ValidationStatus
}
