import WaitingPill from '@/components/game/WaitingPill'
import ListenButton from '@/components/accessibility/ListenButton'
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { CheckCircle2, CircleCheck, Info } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { afterCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { useCategoryScene } from '@/components/layout/sceneContext'
import {
  CHOOSE_BUTTON,
  CHOOSE_MISSING,
  CHOOSE_TITLE,
  choiceOfLabel,
  piecesRemainingChunks,
  pieceProgressText,
  rolledChooseSpeech,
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
  // Under the die, right after it showed "Choose": said first ("You rolled: Choose."), as
  // the die result is not announced on its own.
  afterRoll?: boolean
  onConfirm: (categoryId: CategoryId) => void
}

// Confirming a category replays its accent only if its selection's did not play this
// recently (it would sound twice in a row).
const PICK_REPLAY_AFTER_MS = 2000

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
  afterRoll = false,
  onConfirm,
}: TriviaChooseViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const name = useId()
  const [chosen, setChosen] = useState<CategoryId | null>(shared)
  // Another player chooses: theirs, as the server last said it.
  const selectedId = waitingFor ? shared : chosen
  // The selected category's world appears behind the screen (a preview; the question
  // keeps it after Confirm). Presentation only: the choice is still made by Confirm. No
  // selection yet: the common JUSTSAFE map.
  useCategoryScene(selectedId ?? 'common')
  // Counts confirm attempts without a selection, so the hint is announced each time.
  const [missingAttempts, setMissingAttempts] = useState(0)
  // Read once and briefly: the roll with the instruction ("You rolled: Choose a category.",
  // or "Ana rolled: …") — or, without a roll, the heading — then what remains in each
  // category ("Pieces remaining: Climate Science: one. …"). (The turn was read before the
  // roll, so automatic reading does not repeat it; Listen includes it.)
  const waiting = waitingFor ? [waitingToChooseText(waitingFor)] : []
  const readChunks = [
    afterRoll ? rolledChooseSpeech(waitingFor) : `${CHOOSE_TITLE}.`,
    ...piecesRemainingChunks(options.map(({ category, piece }) => ({ name: category.name, piece }))),
    ...waiting,
  ]
  // After the die: once its landing's sound is over.
  const { settings } = useAccessibility()
  // Listen (2026-12-17, kept here only among the die's screens): the categories and how many
  // parts of each the player has.
  const listenChunks = [...(turnLabel ? [`${turnLabel}.`] : []), ...readChunks]
  useAutoRead('choose', readChunks, afterRoll && settings.gameSounds ? afterCue('landChoose') : 0)
  // Selecting a category plays its short accent (on every device of a room, from the
  // shared choice); confirming it plays it again, unless that same accent has just played
  // for the selection (a quick select + confirm would hear it twice). Very short, so they
  // never pile up; not over a reading in progress (the selection is said by the radio).
  const play = useSoundCue()
  const lastPick = useRef<{ id: CategoryId; at: number } | null>(null)
  const playPick = useCallback(
    (id: CategoryId) => {
      const state = speech.getState()
      if (state.speaking) return
      play(`pick-${id}`)
      lastPick.current = { id, at: Date.now() }
    },
    [play],
  )
  const picked = useRef(selectedId)
  useEffect(() => {
    if (selectedId && selectedId !== picked.current) playPick(selectedId)
    picked.current = selectedId
  }, [selectedId, playPick])

  const confirm = () => {
    if (selectedId) {
      const recent = lastPick.current
      if (!recent || recent.id !== selectedId || Date.now() - recent.at > PICK_REPLAY_AFTER_MS) {
        play(`pick-${selectedId}`)
      }
      onConfirm(selectedId)
    } else setMissingAttempts((n) => n + 1)
  }

  return (
    // Choose a category → the four options, each with its Kit piece → Confirm.
    // On a solid panel: the selected category's world shows behind it. A short window
    // (a laptop): less air, lower tiles, so the panel stays compact beside the large die.
    <section
      aria-labelledby="choose-title"
      className="card-game flex flex-col gap-4 p-4 max-lg:p-(--m-card-pad) max-sm:gap-3 sm:gap-5 sm:p-5 md:gap-6 md:p-6 h-short:md:gap-4 h-short:md:p-5"
    >
      <div className="flex min-w-0 items-center gap-3 max-lg:gap-2">
        {/* Phones and tablets (2026-12-17): the place of the die, which shows "Choose", right
            before the title — the die itself is set here by the stage (trivia.css). */}
        {afterRoll && <span aria-hidden="true" className="trivia-choose-die-slot size-12 shrink-0 lg:hidden" />}
        <h1
          id="choose-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none max-sm:text-xl max-sm:leading-tight sm:text-3xl md:text-4xl h-short:lg:text-3xl"
        >
          {turnLabel && <span className="sr-only">{turnLabel}. </span>}
          {/* Screen readers: "You rolled: Choose a category" (the heading completes it). */}
          {afterRoll && <span className="sr-only">{rolledChooseSpeech(waitingFor).replace(`${CHOOSE_TITLE}.`, '')}</span>}
          {CHOOSE_TITLE}
        </h1>
        {/* At the title's right; phones: the speaker alone (its name stays for screen readers). */}
        <span className="ml-auto shrink-0 max-sm:[&_button]:px-2.5 max-sm:[&_button>span]:sr-only">
          <ListenButton source="choose" chunks={listenChunks} what="the categories" />
        </span>
      </div>

      <fieldset data-dim="" className="flex min-w-0 flex-col">
        {/* The group's name for screen readers; the visible heading above says the same. */}
        <legend className="sr-only">{CHOOSE_TITLE}</legend>
        {/* minmax(0, 1fr): tiles may shrink, so the page never scrolls sideways. */}
        {/* Phones too (mobile review, 2026-11-24): two by two, each tile as tall as the others. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 max-sm:auto-rows-fr max-sm:grid-cols-2 max-sm:gap-2 sm:grid-cols-2 md:gap-4">
          {options.map(({ category, piece }, i) => {
            const checked = selectedId === category.id
            const complete = piece.state === 'complete'
            const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
            return (
              <label
                key={category.id}
                data-category={category.id}
                data-selected={checked || undefined}
                // Complete (trivia.css): a gold frame and a gold "Complete" tag, the
                // category's own colour and icon kept; selecting it still shows its colour.
                data-complete={complete || undefined}
                // The four tiles arrive one after another (trivia.css).
                style={{ '--i': i } as CSSProperties}
                className={cn(
                  'trivia-cat trivia-choice trivia-choice-in trivia-press relative flex min-h-20 cursor-pointer flex-wrap items-center gap-3 rounded-2xl border-2 bg-card p-3 max-sm:min-h-0 max-sm:content-start max-sm:gap-x-2 max-sm:gap-y-1 max-sm:p-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring md:min-h-24 md:p-4 lg:gap-2 lg:p-3 h-short:md:min-h-20 h-short:md:p-3 h-short:lg:min-h-16',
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
                  className="trivia-choice-icon grid size-12 shrink-0 place-items-center rounded-full border-2 max-sm:size-10 md:size-14 lg:size-10"
                >
                  <Icon className="size-6 md:size-7 lg:size-6" />
                </span>
                {/* At least as wide as the longest name ("Disinformation", em: it grows with
                    the text size); when the tile cannot give it that beside the icon, the
                    text goes below it instead of breaking the word. Desktop (2026-11-20): a
                    smaller icon and gaps, and 16px names on a short window, so every name
                    stays on one line and the four tiles have the same height. */}
                <span className="flex min-w-0 grow basis-[7.5em] flex-col gap-0.5 h-short:lg:basis-[6.5em]">
                  {waitingFor && checked && <span className="sr-only">{choiceOfLabel(waitingFor)}: </span>}
                  <span className="text-lg font-semibold [overflow-wrap:anywhere] max-sm:text-base max-sm:leading-snug md:text-xl lg:text-lg h-short:lg:text-base">{category.name}</span>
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
                    {complete ? (
                      // The tick on gold says it (2026-11-26); the word is read, not shown.
                      <span className="inline-flex items-center rounded-full border-2 border-ink bg-reward p-0.5 text-ink">
                        <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                        <span className="sr-only">{pieceProgressText(piece)}</span>
                      </span>
                    ) : (
                      pieceProgressText(piece)
                    )}
                  </span>
                </span>
                {/* Chosen (2026-11-26): a round tick on the tile's top edge, on every device —
                    never a line of its own, so the tile keeps its height. */}
                {checked && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-3 grid -translate-y-1/2 place-items-center rounded-full border-2 border-[color:var(--cat)] bg-card p-px text-[color:var(--cat)]"
                  >
                    <CircleCheck className="size-4" />
                  </span>
                )}
              </label>
            )
          })}
        </div>
      </fieldset>

      {waitingFor ? (
        <WaitingPill text={waitingToChooseText(waitingFor)} name={waitingFor} className="self-start" />
      ) : (
        <div className="flex flex-col gap-3">
          {/* Never silently disabled: pressing it without a choice explains why. */}
          <Button
            size="touch"
            className="trivia-press w-full sm:w-auto sm:self-start md:h-16 md:px-10 md:text-xl h-short:md:h-14"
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
