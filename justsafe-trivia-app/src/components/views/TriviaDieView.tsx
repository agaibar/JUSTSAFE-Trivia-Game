import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CircleCheck, Dices } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import TriviaDie from '@/components/trivia/TriviaDie'
import {
  CONTINUE_BUTTON,
  ROLL_BUTTON,
  ROLL_AGAIN_ANNOUNCEMENT,
  ROLLED_LABEL,
  rolledByLabel,
  rolledHeading,
  rolledSpeech,
  ROLLING_TITLE,
  waitingToContinueText,
  waitingToRollText,
  YOUR_TURN_TITLE,
} from '@/components/trivia/triviaText'
import { MOTION, reducedMotion } from '@/components/trivia/motion'
import { Button } from '@/components/ui/button'
import type { Category } from '@/types/question'
import type { DieFace } from '@/types/trivia'


type TriviaDieViewProps = {
  // The six die faces, for the cube.
  faces: DieFace[]
  categories: Category[]
  // Absent before the roll. With a result, the die spins, then the screen shows it and
  // waits for Continue.
  roll?: DieFace
  // One device: whose turn it is, e.g. "Ana's turn" — the heading before the roll (read
  // aloud), then said first by the focused heading. Absent for one player.
  turnLabel?: string
  // One device: the same player rolls again after a correct answer (said above the turn).
  rollAgain?: boolean
  // Several devices, on every device but the active player's: their name. The die and its
  // result are shown, and what this device waits for replaces Roll and Continue.
  waitingFor?: string
  onRoll: () => void
  onContinue: () => void
}

// The die as a game screen: the cube, whose turn it is, and one action (Roll, then
// Continue), with Listen beside it. The same view stays mounted for the whole turn so the
// cube can spin from its resting pose to the result. The result is revealed only when the
// die stops (at once with reduced motion): then the heading says it, takes the focus
// (screen readers) and automatic reading starts. Nothing advances on its own.
function TriviaDieView({
  faces,
  categories,
  roll,
  turnLabel,
  rollAgain = false,
  waitingFor,
  onRoll,
  onContinue,
}: TriviaDieViewProps) {
  // Already revealed if the view appears with a result (e.g. after a re-mount).
  const [revealed, setRevealed] = useState(roll !== undefined)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const status = !roll ? 'ready' : revealed ? 'revealed' : 'rolling'

  useEffect(() => {
    if (!roll || revealed) return
    // With reduced motion the die does not spin: the result comes at once.
    // The result is revealed when the roll animation ends (trivia.css, --motion-roll).
    const timer = setTimeout(() => setRevealed(true), reducedMotion() ? 0 : MOTION.roll)
    return () => clearTimeout(timer)
  }, [roll, revealed])

  // A new heading element per status (see its key) takes the focus, so screen readers
  // announce each change. A layout effect moves it before the browser paints, so the
  // focus never falls back to the page when the button it was on disappears.
  useLayoutEffect(() => {
    headingRef.current?.focus()
  }, [status])

  const category = roll?.kind === 'category' ? categories.find((c) => c.id === roll.categoryId) : undefined
  const categoryName = category?.name ?? null
  const turn = turnLabel ?? YOUR_TURN_TITLE
  // Before the roll: "Roll again!" first when the same player goes on after a correct
  // answer (One device), then whose turn it is.
  const readyChunks = [...(rollAgain ? [ROLL_AGAIN_ANNOUNCEMENT] : []), `${turn}.`]
  // Listen reads the screen as it is: whose turn, then the result once it is shown.
  const rolled = rolledSpeech(categoryName, waitingFor)
  const listenChunks = status === 'revealed' ? [`${turn}.`, rolled] : readyChunks

  return (
    <section
      aria-labelledby="die-title"
      // Desktop: the die is the centre of the game column, in the height available.
      className="trivia-screen-in flex flex-col items-center justify-center gap-3 py-1 text-center sm:gap-5 sm:py-2 lg:min-h-[min(36rem,calc(100dvh-16rem))] lg:gap-6"
    >
      <div className="sm:py-4">
        <TriviaDie faces={faces} categories={categories} result={roll} settled={revealed} />
      </div>
      {/* Fixed minimum height: the actions below do not jump while the die spins. */}
      <div className="flex min-h-12 flex-col items-center justify-center sm:min-h-16">
        {status === 'ready' && rollAgain && (
          <p aria-hidden="true" className="trivia-roll-again mb-1 inline-flex items-center gap-1.5 text-base font-semibold text-success lg:text-lg">
            <CircleCheck className="size-5 shrink-0" />
            {ROLL_AGAIN_ANNOUNCEMENT}
          </p>
        )}
        <h1
          key={status}
          id="die-title"
          ref={headingRef}
          tabIndex={-1}
          className="flex flex-col items-center text-2xl font-bold outline-none sm:text-3xl lg:text-4xl 2xl:text-5xl"
        >
          {/* Screen readers hear "Roll again!" with the turn, in the focused heading. */}
          {status === 'ready' && rollAgain && <span className="sr-only">{ROLL_AGAIN_ANNOUNCEMENT} </span>}
          {status === 'ready' &&
            (turnLabel && !waitingFor ? (
              // One device. Phones: "Ana's turn". Desktop: "Your turn" (the name is in the turn
              // tracker and on the Kit beside the die). Screen readers always hear the name.
              <>
                <span className="sr-only">{turnLabel}</span>
                <span aria-hidden="true" className="lg:hidden">
                  {turnLabel}
                </span>
                <span aria-hidden="true" className="hidden lg:inline">
                  {YOUR_TURN_TITLE}
                </span>
              </>
            ) : (
              turn
            ))}
          {status === 'rolling' && (
            <>
              {turnLabel && <span className="sr-only">{turnLabel}. </span>}
              {ROLLING_TITLE}
            </>
          )}
          {status === 'revealed' && (
            <>
              {turnLabel && <span className="sr-only">{turnLabel}. </span>}
              {/* The reveal: "You rolled:" small, then the category (or "Choose") in large
                  type and in its colour, once — the die shows its icon. */}
              <span className="text-base font-semibold text-muted-foreground lg:text-lg">
                {waitingFor ? rolledByLabel(waitingFor) : ROLLED_LABEL}:{' '}
              </span>
              <span
                className="trivia-reveal trivia-cat text-3xl text-[color:var(--cat)] sm:text-4xl lg:text-5xl 2xl:text-6xl"
                data-category={category?.id ?? 'choose'}
              >
                {rolledHeading(categoryName)}
              </span>
            </>
          )}
        </h1>
      </div>
      {status !== 'rolling' && (
        // One row, even on a phone: the main action first and wide, Listen beside it.
        <div className="flex w-full items-center justify-center gap-3 sm:w-auto">
          {waitingFor ? (
            <p className="flex-1 text-lg font-semibold text-muted-foreground sm:flex-none">
              {status === 'ready' ? waitingToRollText(waitingFor) : waitingToContinueText(waitingFor)}
            </p>
          ) : status === 'ready' ? (
            <Button size="touch" className="trivia-press flex-1 gap-2 sm:flex-none lg:h-16 lg:px-10 lg:text-xl" onClick={onRoll}>
              <Dices aria-hidden="true" className="size-5 lg:size-6" />
              {ROLL_BUTTON}
            </Button>
          ) : (
            <Button size="touch" className="trivia-press flex-1 sm:flex-none lg:h-16 lg:px-10 lg:text-xl" onClick={onContinue}>
              {CONTINUE_BUTTON}
            </Button>
          )}
          <ListenButton source="die" chunks={listenChunks} what="the die" />
        </div>
      )}
      {/* One device: the new turn is read aloud before the roll; the result is read once
          it is shown (it does not repeat the turn). */}
      {status === 'ready' && turnLabel && <AutoReading chunks={readyChunks} />}
      {status === 'revealed' && <AutoReading chunks={[rolled]} />}
    </section>
  )
}

// Read automatically when it appears (if automatic reading is on).
function AutoReading({ chunks }: { chunks: string[] }) {
  useAutoRead('die', chunks)
  return null
}

export default TriviaDieView
