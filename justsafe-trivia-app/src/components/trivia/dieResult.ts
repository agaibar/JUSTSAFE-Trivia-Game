import type { DieFace } from '@/types/trivia'

// Which face position shows the result (the first "choose" face for a "choose" roll).
export function resultFaceIndex(faces: DieFace[], result: DieFace): number {
  return faces.findIndex((f) =>
    result.kind === 'choose' ? f.kind === 'choose' : f.kind === 'category' && f.categoryId === result.categoryId,
  )
}
