import type { CategoryId, ValidationStatus } from '@/types/question'

// A Resilience Kit element is a learning milestone, unlocked when
// progress in its category reaches `unlockAtProgress` (0–100).
export interface ResilienceElement {
  id: string
  categoryId: CategoryId
  name: string
  represents: string
  whyItMatters: string
  contribution: string
  unlockAtProgress: number
  validationStatus: ValidationStatus
}
