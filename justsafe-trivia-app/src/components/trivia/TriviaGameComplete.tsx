import { useRef, type CSSProperties } from 'react'
import { Dialog } from 'radix-ui'
import { Backpack, Check } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import {
  CELEBRATION_HINT,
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

// The end of the game, over the learning state of the last question: the Kit's four
// pieces come together into the Kit, then the message and two choices.
// - See results (primary) goes on to the result.
// - OK, Escape included, closes it: the last explanation stays on screen, with its own
//   "See results". Nothing is lost by closing it.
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
        <Dialog.Overlay className="trivia-complete-overlay fixed inset-0 z-40 bg-foreground/65 backdrop-blur-sm" />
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
            <Button variant="outline" size="touch" className="sm:min-w-32" onClick={onClose}>
              {CELEBRATION_OK_BUTTON}
            </Button>
          </div>
          <p className="trivia-complete-text -mt-2 text-base text-muted-foreground">{CELEBRATION_HINT}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// Mounted only while open: one automatic reading per celebration.
function CelebrationReading({ firstName, pieces }: { firstName?: string; pieces: number }) {
  useAutoRead('celebration', celebrationSpeech({ firstName, pieces }))
  return null
}

// The picture (decorative; the text says it): the four complete pieces, each in its
// category colour with a tick, gather around the Kit, which then lights up once.
function KitAssembly({ categories }: { categories: Category[] }) {
  return (
    <div aria-hidden="true" className="trivia-assembly relative grid shrink-0 place-items-center">
      <span className="trivia-assembly-ring absolute rounded-full" />
      <span className="trivia-assembly-kit grid place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-lg">
        <Backpack className="size-1/2" />
      </span>
      {categories.map((category, i) => {
        const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
        return (
          <span
            key={category.id}
            data-category={category.id}
            // The four corners around the Kit: (-1,-1), (1,-1), (-1,1), (1,1).
            style={{ '--i': i, '--x': i % 2 ? 1 : -1, '--y': i < 2 ? -1 : 1 } as CSSProperties}
            className="trivia-cat trivia-assembly-piece absolute grid place-items-center rounded-2xl border-[3px]"
          >
            <Icon className="size-1/2" />
            <span className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full border-2 border-card bg-success text-white lg:size-7">
              <Check className="size-4" strokeWidth={3} />
            </span>
          </span>
        )
      })}
    </div>
  )
}

export default TriviaGameComplete
