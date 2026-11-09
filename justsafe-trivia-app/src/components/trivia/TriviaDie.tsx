import { lazy, Suspense, useState } from 'react'
import { Pointer } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { WORLDS } from '@/components/layout/worlds'
import { CHOOSE_FACE_LABEL } from '@/components/trivia/triviaText'
import { resultFaceIndex } from '@/components/trivia/dieResult'
import { loadDie3D, loadedDie3D } from '@/components/trivia/die3d/loadDie3D'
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
// Home: a more frontal view (less from above), as home.css's spin.
const HOME_IDLE = 'rotateX(-12deg) rotateY(-32deg)'
// Whole turns added to the final rotation, so the cube visibly spins.
const SPIN = 720

// The 3D die and three.js: a separate chunk (loadDie3D).
const TriviaDie3D = lazy(loadDie3D)

export type TriviaDieProps = {
  // The six faces, in die order (one per category, then the "choose" faces).
  faces: DieFace[]
  categories: Category[]
  // The face that came up; absent before the roll.
  result?: DieFace
  // The cube has stopped: the result face lights up.
  settled: boolean
  // Home: one short spin at rest (the CSS die spins through home.css instead); `onSpinEnd`
  // when it is over.
  spin?: boolean
  onSpinEnd?: () => void
  // Home: the die at rest beside the board, seen more from the front.
  home?: boolean
  // The final die: every face hidden ("?") until it lands; then the face that came up
  // shows its category.
  mystery?: boolean
}

// The CSS die, without WebGL: a CSS 3D cube with the real faces (each category on its world art, as
// in the Kit, with its icon and name; "Choose" in gold), a shadow on the ground and a
// halo for the result. Its states drive the
// motion in trivia.css: idle (a slow breath) → rolling (crouch, launch, tumble, land) →
// settled (the result face lights up; a "Choose" result lights all four colours).
// Decorative: the result is always given as text by the screen. With reduced motion it
// simply shows the result face.
function CssDie({ faces, categories, result, settled, home = false, mystery = false }: TriviaDieProps) {
  const index = result ? resultFaceIndex(faces, result) : -1
  const front = FRONT[index]
  const transform = front ? `rotateX(${front.x + SPIN}deg) rotateY(${front.y + SPIN}deg)` : home ? HOME_IDLE : IDLE

  return (
    <>
      <div className="trivia-die-shadow" />
      <div className="trivia-die-body">
        <div className="trivia-die-cube" style={{ transform }}>
          {faces.map((face, i) => {
            if (mystery && !(settled && i === index)) {
              return (
                <div key={i} className="trivia-die-face" data-face={i} data-mystery="">
                  <span className="trivia-die-mystery">?</span>
                </div>
              )
            }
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
    </>
  )
}

// WebGL, checked once (never in tests: jsdom has none).
let webgl: boolean | undefined
function supportsWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const canvas = document.createElement('canvas')
      webgl =
        typeof WebGLRenderingContext !== 'undefined' && !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    } catch {
      webgl = false
    }
  }
  return webgl
}

// The Trivia die (V5.2): a real 3D die (WebGL) — rounded edges and corners, each face one
// coloured surface with its world, its icon and its name, a fine ink line along the
// edges; "Choose" in gold. Without WebGL, the CSS die. Its states drive the motion: idle
// (a slow breath) → rolling (crouch, launch, tumble, land) → settled (a "Choose" result
// lights all four colours behind it). It only shows what the game decided. Decorative:
// the result is always given as text by the screen. With reduced motion it simply shows
// the result face.
function TriviaDie(props: TriviaDieProps) {
  const { result, settled, mystery } = props
  const [threeD, setThreeD] = useState(supportsWebGL)
  // Already loaded (Home after the Welcome screen, every die in a game): drawn directly,
  // with no Suspense pause. Decided once, so a die never remounts mid-roll.
  const [Loaded] = useState(loadedDie3D)
  const state = !result ? 'idle' : settled ? 'settled' : 'rolling'

  return (
    <div
      aria-hidden="true"
      className="trivia-die"
      data-state={state}
      data-result={result?.kind}
      data-engine={threeD ? '3d' : 'css'}
      data-mystery={mystery || undefined}
    >
      <div className="trivia-die-halo" />
      {/* The final die, before its roll: a few gold sparkles round it. */}
      {props.mystery && state === 'idle' && (
        <div className="trivia-die-rays">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      )}
      {/* While the 3D chunk loads: nothing yet (the box keeps its place), never the CSS
          die — it would flash for a moment before the real one. */}
      {threeD && Loaded ? (
        <Loaded {...props} onFail={() => setThreeD(false)} />
      ) : threeD ? (
        <Suspense fallback={null}>
          <TriviaDie3D {...props} onFail={() => setThreeD(false)} />
        </Suspense>
      ) : (
        <CssDie {...props} />
      )}
    </div>
  )
}

export default TriviaDie
