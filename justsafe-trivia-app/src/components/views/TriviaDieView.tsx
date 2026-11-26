import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import NameText from '@/components/game/NameText'
import { CircleCheck, Dices, Sparkles } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { afterCue, landingCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { useCategoryScene } from '@/components/layout/sceneContext'
import TriviaDie from '@/components/trivia/TriviaDie'
import {
  CONTINUE_BUTTON,
  FINAL_QUESTION_LABEL,
  FINAL_ROLL_HINT,
  FINAL_ROLL_TITLE,
  finalRolledText,
  finalRollWaitingHint,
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
import { MOTION, reducedMotion, ROLL_LANDING, ROLL_SPIN_START } from '@/components/trivia/motion'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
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
  // "Choose": the category choice, shown under the die in this same view (no Continue
  // in between). Passed once the game is in its choose phase.
  choice?: ReactNode
  // The final die (the player has the four Kit pieces): its faces hidden until it lands,
  // never "Choose", and the screen says it is the final question.
  final?: boolean
  onRoll: () => void
  onContinue: () => void
}

// The die as a game screen: the cube, whose turn it is, and one action (Roll, then
// Continue), with Listen beside it. The same view stays mounted for the whole turn so the
// cube can spin from its resting pose to the result. The result is revealed only when the
// die stops (at once with reduced motion): then the heading says it, takes the focus
// (screen readers) and automatic reading starts. A category result waits for Continue;
// "Choose" opens the choice of category right under the die, in this same view.
function TriviaDieView({
  faces,
  categories,
  roll,
  turnLabel,
  rollAgain = false,
  waitingFor,
  choice,
  final = false,
  onRoll,
  onContinue,
}: TriviaDieViewProps) {
  // Already revealed if the view appears with a result (e.g. after a re-mount).
  const [revealed, setRevealed] = useState(roll !== undefined)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const status = !roll ? 'ready' : revealed ? 'revealed' : 'rolling'

  // Whether there is a result, not the result object: on several devices each message
  // from the server brings a new (equal) object, and the reveal must not start again with
  // each one — it came late, after the die had landed (2026-11-26).
  const hasRoll = roll !== undefined
  useEffect(() => {
    if (!hasRoll || revealed) return
    // With reduced motion the die does not spin: the result comes at once.
    // The result is revealed when the roll animation ends (trivia.css, --motion-roll).
    const timer = setTimeout(() => setRevealed(true), reducedMotion() ? 0 : MOTION.roll)
    return () => clearTimeout(timer)
  }, [hasRoll, revealed])

  // A new heading element per status (see its key) takes the focus, so screen readers
  // announce each change. A layout effect moves it before the browser paints, so the
  // focus never falls back to the page when the button it was on disappears.
  useLayoutEffect(() => {
    headingRef.current?.focus()
  }, [status])

  // Sounds follow what the die does (on every device of a room, from the shared game):
  // the roll, then the landing, with the small accent of the category it landed on (or,
  // for "Choose", a small "an option for you"). A new turn on the device that plays it: a
  // short chime (not when the same player rolls again). Never the only cue: the heading
  // says each, and its reading waits for the landing's sound.
  const play = useSoundCue()
  const landedOn = roll?.kind === 'category' ? roll.categoryId : undefined
  // The roll's two sounds are timed with the throw (2026-11-17): the rattle when the die
  // starts to spin, the landing when it first touches the ground (motion.ts), not at the
  // press and at the reveal. With reduced motion there is no throw: both at once, as the
  // result.
  const cues = useRef({ play, landedOn })
  useLayoutEffect(() => {
    cues.current = { play, landedOn }
  })
  const rolling = status === 'rolling'
  useEffect(() => {
    if (!rolling || reducedMotion()) return
    const timers = [
      setTimeout(() => cues.current.play('roll'), MOTION.roll * ROLL_SPIN_START),
      setTimeout(() => cues.current.play(landingCue(cues.current.landedOn)), MOTION.roll * ROLL_LANDING),
    ]
    return () => timers.forEach(clearTimeout)
  }, [rolling])
  const shown = useRef<typeof status | null>(null)
  useEffect(() => {
    const before = shown.current
    shown.current = status
    if (before === status) return
    if (status === 'rolling') {
      if (reducedMotion()) play('roll')
    } else if (status === 'revealed' && before === 'rolling') {
      if (reducedMotion()) play(landingCue(landedOn))
    }
    // Entering the final question: its own anticipation, once (on every device), in place
    // of the turn's chime.
    else if (status === 'ready' && before === null && final) play('finalQuestion')
    else if (status === 'ready' && before === null && turnLabel && !waitingFor && !rollAgain) play('yourTurn')
  }, [status, play, turnLabel, waitingFor, rollAgain, landedOn, final])

  // "Choose", on the device whose turn it is: once the die shows it, the game moves on to
  // the choice by itself (the Continue of a category result), once. The other devices
  // follow the game.
  const toChoice = status === 'revealed' && roll?.kind === 'choose' && !waitingFor && !choice
  const choiceOpened = useRef(false)
  useEffect(() => {
    if (!toChoice || choiceOpened.current) return
    choiceOpened.current = true
    onContinue()
  }, [toChoice, onContinue])

  const category = roll?.kind === 'category' ? categories.find((c) => c.id === roll.categoryId) : undefined
  const categoryName = category?.name ?? null
  // Before the roll and while it spins (also on the other devices): the common JUSTSAFE
  // map. The die lands → its category's world appears behind the screen; the question
  // keeps the same world, so die → question reads as one action. "Choose": the common map
  // until a category is selected — once the choice is shown, it alone sets the scene.
  useCategoryScene((status === 'revealed' && category?.id) || 'common', !choice)
  const turn = turnLabel ?? YOUR_TURN_TITLE
  // Before the roll: "Roll again!" first when the same player goes on after a correct
  // answer (One device), then whose turn it is.
  // The final die: what it is for, before the roll.
  const finalHint = waitingFor ? finalRollWaitingHint(waitingFor) : FINAL_ROLL_HINT
  const readyChunks = [
    ...(rollAgain ? [ROLL_AGAIN_ANNOUNCEMENT] : []),
    `${turn}.`,
    ...(final ? [`${FINAL_ROLL_TITLE}.`, finalHint] : []),
  ]
  // Listen reads the screen as it is: whose turn, then the result once it is shown.
  const rolled = final && categoryName ? `${finalRolledText(categoryName)}.` : rolledSpeech(categoryName, waitingFor)
  const listenChunks = status === 'revealed' ? [`${turn}.`, rolled] : readyChunks
  const waitingText = waitingFor && (status === 'ready' ? waitingToRollText(waitingFor) : waitingToContinueText(waitingFor))

  return (
    <section
      aria-labelledby={choice ? 'choose-title' : 'die-title'}
      // The stage of the turn: it takes the height left in the viewport and centres the die
      // and its panel in it, at every size (trivia.css: side by side on a short, wide
      // screen). The die's size follows the viewport (trivia.css, --die-size).
      className={cn(
        'trivia-die-stage trivia-screen-in flex flex-1 flex-col items-center justify-center py-1 text-center sm:py-2',
        // "Choose": the die steps back a little (trivia.css) so the choice and Confirm fit.
        // Desktop: the die is the protagonist, its panel compact (2026-11-20).
        choice ? 'trivia-die-choosing gap-2 sm:gap-3' : 'gap-3 sm:gap-5 lg:gap-6 h-short:lg:gap-3',
      )}
    >
      <div className={cn('trivia-die-spot', choice ? 'sm:py-1' : 'sm:py-4 h-short:lg:py-1')}>
        <TriviaDie faces={faces} categories={categories} result={roll} settled={revealed} mystery={final} />
      </div>
      {/* "Choose": the die stays on its face; the categories to choose from below it. */}
      {choice && <div className="trivia-die-side w-full text-left lg:max-w-2xl">{choice}</div>}
      {/* The text and actions on a solid panel (the category world appears behind once
          the die lands); its edge takes the category's colour with the result. */}
      {!choice && (
        <div
          className={cn(
            'trivia-die-panel trivia-die-side card-game flex w-full max-w-2xl flex-col items-center gap-3 px-4 py-5 max-sm:gap-2 max-sm:py-3 sm:gap-4 sm:px-8 sm:py-6 lg:max-w-md lg:gap-3 lg:px-6 lg:py-5 [@media(max-height:32rem)]:py-3',
            status === 'revealed' && 'trivia-cat',
            // The final die: room for its "Final question" banner.
            final && 'lg:max-w-xl',
          )}
          data-category={status === 'revealed' ? (category?.id ?? 'choose') : undefined}
          data-final={final || undefined}
        >
          {/* Fixed minimum height: the actions below do not jump while the die spins. */}
          <div className="flex min-h-12 max-w-full flex-col items-center justify-center sm:min-h-16">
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
              className="flex max-w-full flex-col items-center text-3xl font-bold outline-none md:text-4xl 2xl:text-5xl"
            >
              {/* Screen readers hear "Roll again!" with the turn, in the focused heading. */}
              {status === 'ready' && rollAgain && <span className="sr-only">{ROLL_AGAIN_ANNOUNCEMENT} </span>}
              {/* The final challenge: "Final question" as the hero, on a gold banner. */}
              {status === 'ready' && final && (
                <>
                  <span className="sr-only">{turn}. </span>
                  <span className="trivia-final-hero inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-reward px-4 py-1.5 text-xl font-extrabold tracking-wide whitespace-nowrap text-foreground uppercase shadow-ink-sm sm:gap-2 sm:px-7 sm:text-3xl md:text-4xl">
                    <Sparkles aria-hidden="true" className="size-5 shrink-0 sm:size-6 md:size-8" />
                    {FINAL_ROLL_TITLE}
                    <Sparkles aria-hidden="true" className="size-5 shrink-0 sm:size-6 md:size-8" />
                  </span>
                </>
              )}
              {status === 'ready' &&
                !final &&
                (turnLabel && !waitingFor ? (
                  // One device: "Your turn" (the name is on the band over the Kit — from 1024px
                  // beside the die, below it right above, mobile review 2026-11-24). Screen
                  // readers always hear the name.
                  <>
                    <span className="sr-only">{turnLabel}</span>
                    <span aria-hidden="true" className="lg:hidden">
                      {YOUR_TURN_TITLE}
                    </span>
                    <span aria-hidden="true" className="hidden lg:inline">
                      {YOUR_TURN_TITLE}
                    </span>
                  </>
                ) : waitingFor ? (
                  // Several devices, another player's turn: one line ("Luis Alejandro Fe…'s turn").
                  <NameText text={turn} name={waitingFor} />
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
                  <span className="max-w-full text-base font-semibold text-muted-foreground lg:text-lg">
                    {!final && waitingFor ? (
                      <NameText text={`${rolledByLabel(waitingFor)}: `} name={waitingFor} />
                    ) : (
                      <>{final ? FINAL_QUESTION_LABEL : ROLLED_LABEL}: </>
                    )}
                  </span>
                  <span
                    className="trivia-reveal trivia-cat text-3xl text-[color:var(--cat)] sm:text-4xl lg:text-5xl 2xl:text-6xl h-short:lg:text-4xl"
                    data-category={category?.id ?? 'choose'}
                  >
                    {rolledHeading(categoryName)}
                  </span>
                </>
              )}
            </h1>
            {status === 'ready' && final && <p className="mt-3 max-w-md text-base lg:text-lg">{finalHint}</p>}
            {/* "Choose": the four categories that can be chosen (decorative; the next screen
                lists them by name). */}
            {status === 'revealed' && !category && (
              <ul aria-hidden="true" className="trivia-four mt-3 flex justify-center gap-2 sm:gap-3">
                {categories.map((c, i) => {
                  const Icon = CATEGORY_ICONS[c.id] ?? FALLBACK_CATEGORY_ICON
                  return (
                    <li
                      key={c.id}
                      data-category={c.id}
                      style={{ '--i': i } as CSSProperties}
                      className="trivia-cat trivia-choice-icon grid size-11 place-items-center rounded-full border-2 lg:size-14"
                    >
                      <Icon className="size-5 lg:size-7" />
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          {/* While the die rolls: the actions' room, so the panel keeps its size. */}
          {status === 'rolling' && <div aria-hidden="true" className="h-12 lg:h-16" />}
          {status !== 'rolling' && (
            // One row, even on a phone: the main action first and wide, Listen beside it.
            // Phones, another player's turn (2026-11-25): on a narrow row Listen keeps its icon
            // only (its name stays), so the wait keeps the name readable on one line.
            <div
              className={cn(
                'flex w-full items-center justify-center gap-3 sm:w-auto',
                waitingFor && 'max-sm:@container',
              )}
            >
              {waitingFor ? (
                // One line: a long name gives way ("…"), never the panel's height (2026-11-25).
                // One run of text with one "…" (2026-11-26): sized to its words here, a name in
                // a piece of its own could lose a fraction of a pixel (a 125% screen) and show
                // its own "…" before the message's — "Waiting for Adrian… …".
                <p className="min-w-0 flex-1 text-lg font-semibold text-muted-foreground max-sm:text-base sm:flex-none">
                  <span title={waitingText} className="block truncate text-center">
                    {waitingText}
                  </span>
                </p>
              ) : status === 'ready' ? (
                <Button size="touch" className="trivia-press flex-1 gap-2 sm:flex-none md:h-16 md:px-10 md:text-xl" onClick={onRoll}>
                  <Dices aria-hidden="true" className="size-5 md:size-6" />
                  {ROLL_BUTTON}
                </Button>
              ) : (
                <Button size="touch" className="trivia-press flex-1 sm:flex-none md:h-16 md:px-10 md:text-xl" onClick={onContinue}>
                  {CONTINUE_BUTTON}
                </Button>
              )}
              <span className={cn('shrink-0', waitingFor && '@max-[20rem]:[&_button]:px-2.5 @max-[20rem]:[&_button>span]:sr-only')}>
                <ListenButton source="die" chunks={listenChunks} what="the die" />
              </span>
            </div>
          )}
        </div>
      )}
      {/* One device: the new turn is read aloud before the roll; the result is read once
          it is shown (it does not repeat the turn). "Choose" is read by the choice. */}
      {status === 'ready' && turnLabel && (
        <AutoReading chunks={readyChunks} afterSound={final ? afterCue('finalQuestion') : 0} />
      )}
      {status === 'revealed' && category && <AutoReading chunks={[rolled]} afterSound={afterCue(landingCue(category.id))} />}
    </section>
  )
}

// Read automatically when it appears (if automatic reading is on), after the game's
// sound that comes with it (if game sounds are on).
function AutoReading({ chunks, afterSound = 0 }: { chunks: string[]; afterSound?: number }) {
  const { settings } = useAccessibility()
  useAutoRead('die', chunks, settings.gameSounds ? afterSound : 0)
  return null
}

export default TriviaDieView
