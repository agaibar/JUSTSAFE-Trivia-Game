import { Pointer } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { WORLDS } from '@/components/layout/worlds'
import { CHOOSE_FACE_LABEL } from '@/components/trivia/triviaText'
import type { Category } from '@/types/question'
import type { DieFace } from '@/types/trivia'
import './trivia.css'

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
  // The cube has stopped: the result face lights up.
  settled: boolean
}

// Which face position shows the result (the first "choose" face for a "choose" roll).
function resultFaceIndex(faces: DieFace[], result: DieFace): number {
  return faces.findIndex((f) =>
    result.kind === 'choose' ? f.kind === 'choose' : f.kind === 'category' && f.categoryId === result.categoryId,
  )
}

// The Trivia die: a CSS 3D cube with the real faces (each category on its world art, as
// in the Kit, with its icon and name; "Choose" in gold), a shadow on the ground and a
// halo for the result. Its states drive the
// motion in trivia.css: idle (a slow breath) → rolling (crouch, launch, tumble, land) →
// settled (the result face lights up; a "Choose" result lights all four colours).
// Decorative: the result is always given as text by the screen. With reduced motion it
// simply shows the result face.
function TriviaDie({ faces, categories, result, settled }: TriviaDieProps) {
  const index = result ? resultFaceIndex(faces, result) : -1
  const front = FRONT[index]
  const transform = front ? `rotateX(${front.x + SPIN}deg) rotateY(${front.y + SPIN}deg)` : IDLE
  const state = !result ? 'idle' : settled ? 'settled' : 'rolling'

  return (
    <div aria-hidden="true" className="trivia-die" data-state={state} data-result={result?.kind}>
      <div className="trivia-die-halo" />
      <div className="trivia-die-shadow" />
      <div className="trivia-die-body">
        <div className="trivia-die-cube" style={{ transform }}>
          {faces.map((face, i) => {
            const category = face.kind === 'category' ? categories.find((c) => c.id === face.categoryId) : undefined
            const Icon = face.kind === 'choose' ? Pointer : (CATEGORY_ICONS[face.categoryId] ?? FALLBACK_CATEGORY_ICON)
            const art = face.kind === 'category' ? WORLDS[face.categoryId]?.wide : undefined
            return (
              <div
                key={i}
                className="trivia-die-face trivia-cat"
                data-face={i}
                data-category={face.kind === 'category' ? face.categoryId : 'choose'}
                data-result={settled && i === index}
              >
                {art && <img className="trivia-die-art" src={art} alt="" />}
                <span className="trivia-die-emblem">
                  <Icon className="trivia-die-icon" strokeWidth={1.75} />
                </span>
                <span className="trivia-die-label">{face.kind === 'choose' ? CHOOSE_FACE_LABEL : category?.name}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default TriviaDie
