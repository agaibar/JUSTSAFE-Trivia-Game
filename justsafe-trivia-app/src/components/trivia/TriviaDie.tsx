import { Pointer } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { CHOOSE_FACE_LABEL } from '@/components/trivia/triviaText'
import type { Category } from '@/types/question'
import type { DieFace } from '@/types/trivia'
import './trivia.css'

// The roll lasts 900ms (trivia.css; DIE_ROLL_MS in TriviaDieView).

// Cube rotation that brings each face position (0–5, see trivia.css) to the front.
const FRONT: { x: number; y: number }[] = [
  { x: 0, y: 0 },
  { x: 0, y: -90 },
  { x: 0, y: -180 },
  { x: 0, y: 90 },
  { x: -90, y: 0 },
  { x: 90, y: 0 },
]
// Before the roll: tilted, so it reads as a die (three faces visible).
const IDLE = 'rotateX(-22deg) rotateY(-32deg)'
// Whole turns added to the final rotation, so the cube visibly spins.
const SPIN = 720

type TriviaDieProps = {
  // The six faces, in die order (one per category, then the "choose" faces).
  faces: DieFace[]
  categories: Category[]
  // The face that came up; absent before the roll.
  result?: DieFace
  // The cube has stopped: the result face is marked.
  settled: boolean
}

// Which face position shows the result (the first "choose" face for a "choose" roll).
function resultFaceIndex(faces: DieFace[], result: DieFace): number {
  return faces.findIndex((f) =>
    result.kind === 'choose' ? f.kind === 'choose' : f.kind === 'category' && f.categoryId === result.categoryId,
  )
}

// A CSS 3D cube with the real faces of the Trivia die. Decorative: the result is
// always given as text by the screen. With reduced motion it lands on the result
// face at once (global rule in index.css).
function TriviaDie({ faces, categories, result, settled }: TriviaDieProps) {
  const index = result ? resultFaceIndex(faces, result) : -1
  const front = FRONT[index]
  const transform = front ? `rotateX(${front.x + SPIN}deg) rotateY(${front.y + SPIN}deg)` : IDLE

  return (
    <div aria-hidden="true" className="trivia-die" data-rolling={result !== undefined && !settled}>
      <div className="trivia-die-cube" style={{ transform }}>
        {faces.map((face, i) => {
          const category = face.kind === 'category' ? categories.find((c) => c.id === face.categoryId) : undefined
          const Icon =
            face.kind === 'choose' ? Pointer : (CATEGORY_ICONS[face.categoryId] ?? FALLBACK_CATEGORY_ICON)
          return (
            <div key={i} className="trivia-die-face" data-face={i} data-result={settled && i === index}>
              <Icon className="size-9 shrink-0" />
              <span>{face.kind === 'choose' ? CHOOSE_FACE_LABEL : category?.name}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default TriviaDie
