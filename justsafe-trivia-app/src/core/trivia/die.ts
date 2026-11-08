// The Trivia die: one face per category plus two "choose" faces (6 faces with the four
// JUSTSAFE categories; prototype decision, 2026-10-26). The faces are data, so Express
// can later remove completed categories by filtering them.
import type { Random } from '@/core/random'
import type { CategoryId } from '@/types/question'
import type { DieFace } from '@/types/trivia'

export const CHOOSE_FACES = 2

export function dieFaces(categoryIds: CategoryId[]): DieFace[] {
  return [
    ...categoryIds.map((categoryId): DieFace => ({ kind: 'category', categoryId })),
    ...Array.from({ length: CHOOSE_FACES }, (): DieFace => ({ kind: 'choose' })),
  ]
}

// The final die (rolled with the four Kit pieces): one face per category, no "choose".
export function finalDieFaces(categoryIds: CategoryId[]): DieFace[] {
  return categoryIds.map((categoryId): DieFace => ({ kind: 'category', categoryId }))
}

// Every face is equally likely.
export function rollDie(faces: DieFace[], random: Random): DieFace {
  return faces[Math.floor(random() * faces.length)]
}
