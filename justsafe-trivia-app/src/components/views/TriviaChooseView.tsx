import { useId, useState, type CSSProperties } from 'react'
import { CheckCircle2, CircleCheck, Info } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { useCategoryScene } from '@/components/layout/sceneContext'
import {
  CHOOSE_BUTTON,
  CHOOSE_MISSING,
  CHOOSE_TITLE,
  choiceOfLabel,
  pieceProgressText,
  waitingToChooseText,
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
  // Several devices, on every device but the active player's: their name. The categories
  // are shown, not chosen.
  waitingFor?: string
  // Several devices: the category the active player has chosen, not confirmed yet. Marked
  // on the other devices; restored on the active one after a reload.
  selectedId?: CategoryId | null
  // Several devices: the active player chose a category (only shown to the others).
  onSelect?: (categoryId: CategoryId) => void
  onConfirm: (categoryId: CategoryId) => void
}

// After a "Choose" face: Select → (change freely) → Confirm category, never on
// selection (as with answers). Native radios keep keyboard and screen-reader
// behaviour standard; each tile shows the Kit progress so the choice is informed.
// Only the categories passed in can be chosen (the engine refuses any other).
function TriviaChooseView({
  options,
  turnLabel,
  waitingFor,
  selectedId: shared = null,
  onSelect,
  onConfirm,
}: TriviaChooseViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const name = useId()
  const [chosen, setChosen] = useState<CategoryId | null>(shared)
  // Another player chooses: theirs, as the server last said it.
  const selectedId = waitingFor ? shared : chosen
  // The selected category's world appears behind the screen (a preview; the question
  // keeps it after Confirm). Presentation only: the choice is still made by Confirm.
  useCategoryScene(selectedId)
  // Counts confirm attempts without a selection, so the hint is announced each time.
  const [missingAttempts, setMissingAttempts] = useState(0)
  // In screen order: the heading, then each category with its Kit progress. (The turn was
  // read before the roll, so automatic reading does not repeat it; Listen includes it.)
  const categoryChunks = options.map(({ category, piece }) => `${category.name}: ${pieceProgressText(piece)}.`)
  const waiting = waitingFor ? [waitingToChooseText(waitingFor)] : []
  useAutoRead('choose', [`${CHOOSE_TITLE}.`, ...categoryChunks, ...waiting])
  const listenChunks = [...(turnLabel ? [`${turnLabel}.`] : []), `${CHOOSE_TITLE}.`, ...categoryChunks, ...waiting]

  const confirm = () => {
    if (selectedId) onConfirm(selectedId)
    else setMissingAttempts((n) => n + 1)
  }

  return (
    // Choose a category → the four options, each with its Kit piece → Confirm.
    // On a solid panel: the selected category's world shows behind it.
    <section aria-labelledby="choose-title" className="card-game flex flex-col gap-5 p-4 sm:p-5 lg:gap-6 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          id="choose-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl lg:text-4xl"
        >
          {turnLabel && <span className="sr-only">{turnLabel}. </span>}
          {CHOOSE_TITLE}
        </h1>
        <ListenButton source="choose" chunks={listenChunks} what="the categories" />
      </div>

      <fieldset className="flex min-w-0 flex-col">
        {/* The group's name for screen readers; the visible heading above says the same. */}
        <legend className="sr-only">{CHOOSE_TITLE}</legend>
        {/* minmax(0, 1fr): tiles may shrink, so the page never scrolls sideways. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:gap-4">
          {options.map(({ category, piece }, i) => {
            const checked = selectedId === category.id
            const complete = piece.state === 'complete'
            const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
            return (
              <label
                key={category.id}
                data-category={category.id}
                data-selected={checked || undefined}
                // The four tiles arrive one after another (trivia.css).
                style={{ '--i': i } as CSSProperties}
                className={cn(
                  'trivia-cat trivia-choice trivia-choice-in trivia-press flex min-h-20 cursor-pointer items-center gap-3 rounded-2xl border-2 bg-card p-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring lg:p-4',
                  // Selected (trivia.css): a thick frame and tint in the category's colour, its
                  // icon filled, and the radio's own dot — never colour alone.
                  !checked && 'border-input hover:border-primary/60',
                )}
              >
                <input
                  type="radio"
                  name={name}
                  // Another player chooses: seen, not chosen here.
                  disabled={waitingFor !== undefined}
                  checked={checked}
                  onChange={() => {
                    setChosen(category.id)
                    setMissingAttempts(0)
                    onSelect?.(category.id)
                  }}
                  className="size-5 shrink-0 accent-primary focus-visible:outline-none"
                />
                <span
                  aria-hidden="true"
                  className="trivia-choice-icon grid size-12 shrink-0 place-items-center rounded-full border-2"
                >
                  <Icon className="size-6" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {waitingFor && checked && (
                    <span className="inline-flex items-center gap-1 text-base font-bold text-primary">
                      <CircleCheck aria-hidden="true" className="size-5" />
                      {choiceOfLabel(waitingFor)}
                      <span className="sr-only">: </span>
                    </span>
                  )}
                  <span className="text-lg font-semibold [overflow-wrap:anywhere]">{category.name}</span>
                  {/* The Kit piece: dots and words (and a tick when complete), never colour alone. */}
                  <span className="flex items-center gap-1.5 text-base text-muted-foreground">
                    <span aria-hidden="true" className="flex gap-0.5">
                      {Array.from({ length: piece.partsPerPiece }, (_, i) => (
                        <span
                          key={i}
                          className={cn(
                            'size-2.5 rounded-full border border-reward-border',
                            i < piece.parts && 'bg-reward',
                          )}
                        />
                      ))}
                    </span>
                    {complete && <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-reward-foreground" />}
                    {pieceProgressText(piece)}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {waitingFor ? (
        <p className="text-lg font-semibold text-muted-foreground">{waitingToChooseText(waitingFor)}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Never silently disabled: pressing it without a choice explains why. */}
          <Button
            size="touch"
            className="trivia-press w-full sm:w-auto sm:self-start lg:h-16 lg:px-10 lg:text-xl"
            onClick={confirm}
          >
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
      )}
    </section>
  )
}

export default TriviaChooseView
