import { useId, useState } from 'react'
import { CheckCircle2, Info } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import {
  CHOOSE_BUTTON,
  CHOOSE_HINT,
  CHOOSE_MISSING,
  CHOOSE_TITLE,
  pieceProgressText,
} from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'

type TriviaChooseViewProps = {
  // The categories of this game, each with the player's current Kit piece.
  options: { category: Category; piece: TriviaPiece }[]
  // One device: whose turn it is, e.g. "Ana's turn" (heading and reading). Absent for one
  // player.
  turnLabel?: string
  onConfirm: (categoryId: CategoryId) => void
}

// After a "Choose" face: Select → (change freely) → Confirm category, never on
// selection (as with answers). Native radios keep keyboard and screen-reader
// behaviour standard; each tile shows the Kit progress so the choice is informed.
// Only the categories passed in can be chosen (the engine refuses any other).
function TriviaChooseView({ options, turnLabel, onConfirm }: TriviaChooseViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const name = useId()
  const hintId = `${name}-hint`
  const [selectedId, setSelectedId] = useState<CategoryId | null>(null)
  // Counts confirm attempts without a selection, so the hint is announced each time.
  const [missingAttempts, setMissingAttempts] = useState(0)
  // In screen order: the heading, then each category with its Kit progress. (The turn was
  // read before the roll, so automatic reading does not repeat it; Listen includes it.)
  const categoryChunks = options.map(({ category, piece }) => `${category.name}: ${pieceProgressText(piece)}.`)
  useAutoRead('choose', [`${CHOOSE_TITLE}.`, ...categoryChunks])
  const listenChunks = [...(turnLabel ? [`${turnLabel}.`] : []), `${CHOOSE_TITLE}.`, ...categoryChunks]

  const confirm = () => {
    if (selectedId) onConfirm(selectedId)
    else setMissingAttempts((n) => n + 1)
  }

  return (
    <section aria-labelledby="choose-title" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 id="choose-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
          {turnLabel && <span className="sr-only">{turnLabel}. </span>}
          {CHOOSE_TITLE}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <p id={hintId} className="min-w-[9em] flex-1 text-muted-foreground">
            {CHOOSE_HINT}
          </p>
          <ListenButton source="choose" chunks={listenChunks} what="the categories" />
        </div>
      </div>

      <fieldset aria-describedby={hintId} className="flex min-w-0 flex-col gap-3">
        {/* The group's name for screen readers; the visible heading above says the same. */}
        <legend className="sr-only">{CHOOSE_TITLE}</legend>
        {/* minmax(0, 1fr): tiles may shrink, so the page never scrolls sideways. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {options.map(({ category, piece }) => {
            const checked = selectedId === category.id
            const complete = piece.state === 'complete'
            const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
            return (
              <label
                key={category.id}
                className={cn(
                  'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                  checked ? 'border-primary font-semibold' : 'border-input',
                )}
              >
                <input
                  type="radio"
                  name={name}
                  checked={checked}
                  onChange={() => {
                    setSelectedId(category.id)
                    setMissingAttempts(0)
                  }}
                  className="size-5 shrink-0 accent-primary focus-visible:outline-none"
                />
                <Icon aria-hidden="true" className="size-6 shrink-0 text-primary" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="[overflow-wrap:anywhere]">{category.name}</span>
                  {/* Progress by text (and a tick when complete), never by colour alone. */}
                  <span className="flex items-center gap-1 text-base font-normal text-muted-foreground">
                    {complete && <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-primary" />}
                    Kit piece: {pieceProgressText(piece)}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        {/* Never silently disabled: pressing it without a choice explains why. */}
        <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={confirm}>
          {CHOOSE_BUTTON}
        </Button>
        <div role="alert">
          {missingAttempts > 0 && (
            <p key={missingAttempts} className="flex items-center gap-2 font-semibold text-learning">
              <Info aria-hidden="true" className="size-5 shrink-0" />
              {CHOOSE_MISSING}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default TriviaChooseView
