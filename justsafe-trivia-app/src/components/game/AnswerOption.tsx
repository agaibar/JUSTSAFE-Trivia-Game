import type { ReactNode } from 'react'
import { Check, CircleCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { QUESTION_TEXT } from '@/components/game/gameText'

export type AnswerResult = {
  tone: 'correct' | 'learning'
  label: string
}

// Choice mode: one native radio of the answer group. Selecting is not answering.
export type AnswerChoice = {
  name: string
  checked: boolean
  onChange: () => void
}

type AnswerOptionProps = {
  letter: string
  children: ReactNode
  // Choice mode (before "Confirm answer"): the tile is a radio.
  choice?: AnswerChoice
  // Result mode (feedback recap): a static tile with a text label.
  result?: AnswerResult
  // The recap in the learning state's two columns (its container from 48rem): a tighter
  // tile and key, so the result, the answers and Next fit the window (2026-11-20).
  compact?: boolean
  // Choice mode: the tile's spacing for the number of answers (answerLayout's
  // threeAnswerSpacing).
  spacing?: string
}

// One answer tile. The letter helps group play ("I think B") and read-aloud
// ("Option A: …"); screen readers hear it as part of the name.
function AnswerOption({ letter, children, choice, result, compact = false, spacing }: AnswerOptionProps) {
  const selected = choice?.checked ?? false
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          // V5.2: a round ink key, filled once chosen.
          'grid size-10 shrink-0 place-items-center rounded-full border-2 text-lg font-black transition-colors max-sm:size-9',
          !result && selected && 'border-primary bg-primary text-primary-foreground',
          !result &&
            !selected &&
            'border-ink bg-card group-hover:bg-primary group-hover:text-primary-foreground',
          result?.tone === 'correct' && 'border-success bg-success text-primary-foreground',
          result?.tone === 'learning' && 'border-learning-border bg-card text-learning',
          compact && '@3xl:size-8 @3xl:text-base',
        )}
      >
        {letter}
      </span>
      {/* A very long word never runs out of the tile (no sideways scroll on a phone). */}
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="sr-only">{letter}: </span>
        {children}
      </span>
    </>
  )

  const base =
    // 56px on short windows, 64px where there is height (never under the 44px minimum).
    // An answer on two lines: snug lines, the same size (2026-11-20). A short desktop
    // window (under 50rem high): 48px (2026-11-20).
    'flex h-full min-h-14 w-full items-center gap-4 rounded-xl border-2 px-4 py-2.5 text-left text-lg leading-snug font-semibold h-tall:min-h-16 h-tall:py-3 h-short:lg:min-h-12 h-short:lg:py-2' +
    // Phones (mobile review, 2026-11-24): less air around the answer, never a smaller
    // answer — the same 18px text, a 48px target.
    ' max-sm:min-h-12 max-sm:gap-3 max-sm:px-3 max-sm:py-1.5 max-sm:h-tall:min-h-12 max-sm:h-tall:py-1.5'

  // Result (the learning state's recap): "✓ Your answer" / "Correct answer" is a tag on
  // the tile's top edge, as "Selected" (2026-11-23), not a line of its own, so the answer
  // starts on the tile's first line. Read first: "Your answer: A: …".
  if (result) {
    return (
      <div
        className={cn(
          base,
          'relative',
          compact && '@3xl:min-h-0 @3xl:gap-3 @3xl:py-2 h-tall:@3xl:min-h-0 h-tall:@3xl:py-2',
          result.tone === 'correct'
            ? 'border-3 border-success-border bg-success-surface shadow-[0_3px_0_var(--success-border)]'
            : 'border-3 border-learning-border bg-learning-surface shadow-[0_3px_0_var(--learning-border)]',
        )}
      >
        <span
          className={cn(
            // One line: a long name ("Luis Alejandro's answer") ends in "…" inside the tile.
            'absolute top-0 right-4 inline-flex max-w-[calc(100%-2rem)] -translate-y-1/2 items-center gap-1 rounded-full border-2 bg-card px-2 text-sm leading-tight font-bold whitespace-nowrap',
            result.tone === 'correct' ? 'border-success-border text-success' : 'border-learning-border text-learning',
          )}
        >
          {result.tone === 'correct' && <Check aria-hidden="true" className="size-4 shrink-0" />}
          <span className="min-w-0 truncate" title={result.label}>
            {result.label}
          </span>
          <span className="sr-only">: </span>
        </span>
        {content}
      </div>
    )
  }

  // Selected: thicker primary outline, filled letter, check icon and "Selected" text,
  // so the choice never depends on colour alone. V5.2: ink outline on a hard ink edge.
  // The "✓ Selected" tag sits on the tile's top edge, at its right (2026-11-23), not on a
  // line of its own: selecting never changes the tile's height, so the answers and
  // Confirm do not move.
  return (
    <label
      className={cn(
        base,
        'group relative cursor-pointer text-card-foreground transition-[background-color,box-shadow,translate] duration-150 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
        spacing,
        // Solid surfaces only (2026-12-16): the answers float on the world, so a translucent
        // tint let the scene show through the text. The tint is mixed into the card colour.
        // Hover: a lift and a deeper ink edge; selected: the primary outline and tint.
        selected
          ? 'border-primary bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] shadow-[0_3px_0_var(--primary)] ring-2 ring-primary'
          : 'border-ink bg-card shadow-[0_3px_0_var(--ink)] hover:-translate-y-0.5 hover:bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] hover:shadow-[0_5px_0_var(--ink)] motion-reduce:hover:translate-y-0',
      )}
    >
      <input
        type="radio"
        name={choice?.name}
        checked={selected}
        onChange={choice?.onChange}
        className="sr-only"
      />
      {content}
      {/* The radio's checked state is what assistive technology announces. */}
      {/* Every device of a room shows the same tag on the same answer (QuestionView's
          WatchedChoices, 2026-11-26). */}
      {selected && (
        <span
          aria-hidden="true"
          className="absolute top-0 right-4 inline-flex -translate-y-1/2 items-center gap-1 rounded-full border-2 border-primary bg-card px-2 text-sm leading-tight font-bold text-primary"
        >
          <CircleCheck className="size-4 shrink-0" />
          {QUESTION_TEXT.selected}
        </span>
      )}
    </label>
  )
}

export default AnswerOption
