import { useEffect, useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import TriviaDie from '@/components/trivia/TriviaDie'
import {
  CONTINUE_BUTTON,
  ROLL_BUTTON,
  ROLL_HINT,
  ROLL_TITLE,
  ROLLING_TITLE,
  rolledDetail,
  rolledTitle,
} from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import type { Category } from '@/types/question'
import type { DieFace } from '@/types/trivia'

// The roll animation (trivia.css). The result is revealed when it ends.
const DIE_ROLL_MS = 900

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

type TriviaDieViewProps = {
  // The six die faces, for the cube.
  faces: DieFace[]
  categories: Category[]
  // Absent before the roll. With a result, the die spins, then the screen shows it and
  // waits for Continue.
  roll?: DieFace
  onRoll: () => void
  onContinue: () => void
}

// The die, before and after the roll; the same view stays mounted for the whole turn so
// the cube can spin from its resting pose to the result. The result is revealed only
// when the die stops (at once with reduced motion): then the heading says it, takes the
// focus (screen readers) and automatic reading starts. Nothing advances on its own.
function TriviaDieView({ faces, categories, roll, onRoll, onContinue }: TriviaDieViewProps) {
  // Already revealed if the view appears with a result (e.g. after a re-mount).
  const [revealed, setRevealed] = useState(roll !== undefined)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const status = !roll ? 'ready' : revealed ? 'revealed' : 'rolling'

  useEffect(() => {
    if (!roll || revealed) return
    // With reduced motion the die does not spin: the result comes at once.
    const timer = setTimeout(() => setRevealed(true), prefersReducedMotion() ? 0 : DIE_ROLL_MS)
    return () => clearTimeout(timer)
  }, [roll, revealed])

  // A new heading element per status (see its key) takes the focus, so screen readers
  // announce each change: "Roll the die", "Rolling the die…", "You rolled: …".
  useEffect(() => {
    headingRef.current?.focus()
  }, [status])

  const category = roll?.kind === 'category' ? categories.find((c) => c.id === roll.categoryId) : undefined
  const categoryName = category?.name ?? null
  const title = status === 'ready' ? ROLL_TITLE : status === 'rolling' ? ROLLING_TITLE : rolledTitle(categoryName)

  return (
    <section aria-labelledby="die-title" className="flex flex-col items-center gap-6 py-2 text-center">
      <div className="py-4">
        <TriviaDie faces={faces} categories={categories} result={roll} settled={revealed} />
      </div>
      {/* Fixed minimum height: the button below does not jump while the die spins. */}
      <div className="flex min-h-20 flex-col gap-2">
        <h1
          key={status}
          id="die-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          {title}
        </h1>
        {status === 'ready' && <p className="text-muted-foreground">{ROLL_HINT}</p>}
        {status === 'revealed' && <p className="text-muted-foreground">{rolledDetail(categoryName)}</p>}
      </div>
      {status === 'ready' && (
        <Button size="touch" className="w-full gap-2 sm:w-auto" onClick={onRoll}>
          <Dices aria-hidden="true" className="size-5" />
          {ROLL_BUTTON}
        </Button>
      )}
      {status === 'revealed' && (
        <>
          <RolledReading title={rolledTitle(categoryName)} detail={rolledDetail(categoryName)} />
          <Button size="touch" className="w-full sm:w-auto" onClick={onContinue}>
            {CONTINUE_BUTTON}
          </Button>
        </>
      )}
    </section>
  )
}

// Read automatically when the result appears (if automatic reading is on).
function RolledReading({ title, detail }: { title: string; detail: string }) {
  useAutoRead('die', [`${title}.`, detail])
  return null
}

export default TriviaDieView
