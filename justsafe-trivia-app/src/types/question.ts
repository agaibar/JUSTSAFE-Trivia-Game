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
// 'mock' marks artificial development content (src/content-dev), never shipped.
export type ValidationStatus = 'draft' | 'validated' | 'mock'

export interface AnswerOption {
  id: string
  text: string
}

// Educational content shown after every answer, correct or not.
// The verdict wording ("Correct!" / "Not quite.") belongs to the interface.
export interface Feedback {
  explanation: string
  takeaway: string
  resilienceConnection: string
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
  options: [AnswerOption, AnswerOption, AnswerOption, AnswerOption]
  correctOptionId: string
  feedback: Feedback
  source?: SourceReference
  validationStatus: ValidationStatus
}
