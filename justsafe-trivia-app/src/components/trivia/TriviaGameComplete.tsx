import { useEffect, useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { afterCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import TriviaKitMap from '@/components/trivia/TriviaKitMap'
import {
  CELEBRATION_OK_BUTTON,
  CELEBRATION_TITLE,
  celebrationLines,
  celebrationSpeech,
  GAME_COMPLETE_LABEL,
  SEE_RESULTS_BUTTON,
} from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import type { Category } from '@/types/question'
import './trivia.css'

type TriviaGameCompleteProps = {
  open: boolean
  // One device: the player who completed the Kit first (One player: no name).
  firstName?: string
  // The Kit's categories (all complete), for the picture.
  categories: Category[]
  onSeeResults: () => void
  // Closes the celebration: back to the learning state of the last question.
  onClose: () => void
}

// The end of the game, over the learning state of the last question: the complete Kit
// (8/8) comes together, then the message and two choices.
// - See results (primary) goes on to the result.
// - "Back to the explanation", Escape included, closes it: the last explanation stays on
//   screen, with its own "See results". Nothing is lost by closing it.
// - Focus starts on the title, so a keyboard user still pressing Enter from the answer
//   does not skip the celebration; Tab reaches the choices. On OK, focus returns to the
//   verdict of the last answer.
// - A tap outside does nothing (only an explicit choice or Escape closes it).
// - Reduced motion: no movement, the same content at once.
function TriviaGameComplete({ open, firstName, categories, onSeeResults, onClose }: TriviaGameCompleteProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const lines = celebrationLines({ firstName, pieces: categories.length })

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        {/* Phones and tablets (mobile review, 2026-11-25): no frosted veil — softening the whole
            game (its illustrated world included) as the dialog arrives made its first frames
            stutter on a phone; the dark veil alone sets it apart. */}
        <Dialog.Overlay className="trivia-complete-overlay fixed inset-0 z-40 bg-foreground/65 backdrop-blur-sm max-lg:backdrop-blur-none" />
        <Dialog.Content
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            titleRef.current?.focus()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            // OK: back to the verdict. See results: the result focuses its own heading.
            document.getElementById('verdict')?.focus({ preventScroll: true })
          }}
          onPointerDownOutside={(event) => event.preventDefault()}
          className="trivia-complete fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5 overflow-y-auto rounded-3xl border-2 border-reward-border bg-card px-5 py-6 text-center text-card-foreground shadow-2xl outline-none sm:px-8 sm:py-8 lg:max-w-2xl lg:gap-6 lg:px-12 lg:py-10 2xl:max-w-4xl 2xl:gap-8 2xl:py-14"
        >
          {open && <CelebrationReading firstName={firstName} pieces={categories.length} />}
          <KitAssembly categories={categories} />

          <div className="flex flex-col items-center gap-2">
            <p className="trivia-complete-text text-sm font-bold tracking-widest text-reward-foreground uppercase lg:text-base">
              {GAME_COMPLETE_LABEL}
            </p>
            <Dialog.Title
              ref={titleRef}
              tabIndex={-1}
              className="trivia-complete-text text-3xl leading-tight font-extrabold text-balance outline-none sm:text-4xl lg:text-5xl 2xl:text-6xl"
            >
              {CELEBRATION_TITLE}
            </Dialog.Title>
          </div>

          <Dialog.Description asChild>
            <div className="trivia-complete-text flex flex-col gap-1 text-lg text-balance lg:text-xl 2xl:text-2xl">
              {lines.map((line, i) => (
                <p key={line} className={i === 0 && firstName ? 'font-bold' : 'text-muted-foreground'}>
                  {line}
                </p>
              ))}
            </div>
          </Dialog.Description>

          <div className="trivia-complete-text flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:justify-center">
            <Button size="touch" className="sm:min-w-48" onClick={onSeeResults}>
              {SEE_RESULTS_BUTTON}
            </Button>
            <Button variant="outline" size="touch" className="gap-2 sm:min-w-32" onClick={onClose}>
              <ArrowLeft aria-hidden="true" className="size-5" />
              {CELEBRATION_OK_BUTTON}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// Mounted only while open: the complete Kit's sound, then one automatic reading per
// celebration (once the sound is over, so they do not overlap).
function CelebrationReading({ firstName, pieces }: { firstName?: string; pieces: number }) {
  const play = useSoundCue()
  const { settings } = useAccessibility()
  useEffect(() => play('kitComplete'), [play])
  useAutoRead('celebration', celebrationSpeech({ firstName, pieces }), settings.gameSounds ? afterCue('kitComplete') : 0)
  return null
}


// The picture (decorative; the text says it): the complete Resilience Kit, its four
// pieces coming together from the corners, then its core lighting up once (trivia.css).
function KitAssembly({ categories }: { categories: Category[] }) {
  // Every piece is complete when the game ends.
  const pieces = categories.map((category) => ({
    category,
    piece: { categoryId: category.id, parts: 2, partsPerPiece: 2, state: 'complete' as const },
  }))
  return (
    <div aria-hidden="true" className="trivia-assembly relative grid shrink-0 place-items-center">
      <span className="trivia-assembly-ring absolute rounded-full" />
      <TriviaKitMap pieces={pieces} playerId="celebration" className="relative block size-full" />
    </div>
  )
}

export default TriviaGameComplete
