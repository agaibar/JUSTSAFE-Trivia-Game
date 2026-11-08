import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Pointer, type LucideIcon } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { WORLDS } from '@/components/layout/worlds'
import type { TriviaDieProps } from '@/components/trivia/TriviaDie'
import { resultFaceIndex } from '@/components/trivia/dieResult'
import { MOTION, reducedMotion } from '@/components/trivia/motion'
import { CHOOSE_FACE_LABEL } from '@/components/trivia/triviaText'
import { DieScene, POSITION_SIDE } from '@/components/trivia/die3d/DieScene'
import { faceCanvas, loadFaceFont, mysteryCanvas, type FaceArt } from '@/components/trivia/die3d/dieTextures'
import type { Category } from '@/types/question'
import type { DieFace } from '@/types/trivia'

type TriviaDie3DProps = TriviaDieProps & {
  // WebGL could not start: the CSS die takes over.
  onFail: () => void
}

// An icon as SVG markup, to draw it on a face.
function iconMarkup(Icon: LucideIcon) {
  return (colour: string, strokeWidth: number) => {
    const holder = document.createElement('div')
    const root = createRoot(holder)
    flushSync(() => root.render(<Icon color={colour} strokeWidth={strokeWidth} />))
    const markup = holder.innerHTML
    root.unmount()
    return markup
  }
}

function faceArt(face: DieFace, categories: Category[]): FaceArt {
  if (face.kind === 'choose') return { id: 'choose', name: CHOOSE_FACE_LABEL, icon: iconMarkup(Pointer) }
  const category = categories.find((c) => c.id === face.categoryId)
  return {
    id: face.categoryId,
    name: category?.name ?? '',
    icon: iconMarkup(CATEGORY_ICONS[face.categoryId] ?? FALLBACK_CATEGORY_ICON),
    art: WORLDS[face.categoryId]?.wide,
  }
}

// The six face canvases in box side order, drawn once per set of faces and contrast
// (every die of the session reuses them).
const drawn = new Map<string, Promise<HTMLCanvasElement[]>>()
function drawFaces(key: string, faces: DieFace[], categories: Category[], highContrast: boolean, mystery: boolean) {
  let canvases = drawn.get(key)
  if (!canvases) {
    canvases = loadFaceFont().then(async () => {
      const bySide: HTMLCanvasElement[] = []
      for (const [position, face] of faces.entries()) {
        const canvas = mystery
          ? await mysteryCanvas(highContrast)
          : await faceCanvas(faceArt(face, categories), highContrast)
        canvas.dataset.choose = String(face.kind === 'choose')
        bySide[POSITION_SIDE[position]] = canvas
      }
      return bySide
    })
    drawn.set(key, canvases)
  }
  return canvases
}

// The 3D die on its canvas (see TriviaDie): it follows the game's result and timing.
function TriviaDie3D({
  faces,
  categories,
  result,
  settled,
  spin = false,
  onSpinEnd,
  home = false,
  mystery = false,
  onFail,
}: TriviaDie3DProps) {
  const holderRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<DieScene | null>(null)
  const [ready, setReady] = useState(false)
  const { settings } = useAccessibility()
  const highContrast = settings.highContrast

  // The faces as text, so a new array with the same faces does not redraw them.
  const key = useMemo(
    () =>
      JSON.stringify([
        highContrast,
        mystery,
        faces.map((f) => (f.kind === 'choose' ? 'choose' : f.categoryId)),
        categories.map((c) => c.name),
      ]),
    [faces, categories, highContrast, mystery],
  )
  const thrown = useRef<number | undefined>(undefined)
  const rewarded = useRef(false)
  const latest = useRef({ faces, categories, onFail, onSpinEnd })
  useLayoutEffect(() => {
    latest.current = { faces, categories, onFail, onSpinEnd }
  })

  useEffect(() => {
    const holder = holderRef.current
    if (!holder) return
    let scene: DieScene
    try {
      scene = new DieScene(holder, { highContrast, reducedMotion, rollMs: MOTION.roll, home })
    } catch {
      latest.current.onFail()
      return
    }
    let active = true
    sceneRef.current = scene
    // A new scene starts at rest: the result (if any) is shown again on it.
    thrown.current = undefined
    rewarded.current = false
    drawFaces(key, latest.current.faces, latest.current.categories, highContrast, mystery)
      .then((canvases) => {
        if (!active) return
        scene.setFaces(canvases)
        setReady(true)
      })
      .catch(() => active && latest.current.onFail())
    return () => {
      active = false
      sceneRef.current = null
      setReady(false)
      scene.dispose()
    }
  }, [key, highContrast, home, mystery])

  // The result, as the game gives it: thrown when it comes, at once if it is already
  // there (reduced motion, or the die appears mid-turn); "Choose" lights up once landed.
  const side = result ? POSITION_SIDE[resultFaceIndex(faces, result)] : undefined
  useEffect(() => {
    const scene = sceneRef.current
    if (!ready || !scene) return
    if (side === undefined) {
      thrown.current = undefined
      rewarded.current = false
      scene.rest()
      return
    }
    if (thrown.current !== side) {
      thrown.current = side
      scene.throw(side, settled)
    }
    if (settled && result?.kind === 'choose' && !rewarded.current) {
      rewarded.current = true
      scene.reward(side)
    }
  }, [ready, side, settled, result?.kind])

  // The final die has landed: its hidden face shows the category that came up.
  const revealedFace = mystery && settled && result ? result : undefined
  useEffect(() => {
    const scene = sceneRef.current
    if (!ready || !scene || !revealedFace || side === undefined) return
    let active = true
    void faceCanvas(faceArt(revealedFace, latest.current.categories), highContrast).then((canvas) => {
      if (active) scene.setFace(side, canvas)
    })
    return () => {
      active = false
    }
  }, [ready, revealedFace, side, highContrast])

  // Home: one spin, then tell the page.
  useEffect(() => {
    if (!spin) return
    const done = () => latest.current.onSpinEnd?.()
    const scene = sceneRef.current
    if (!scene || !ready) return done()
    scene.spinOnce(done)
  }, [spin, ready])

  return <div ref={holderRef} className="trivia-die-3d" />
}

export default TriviaDie3D
