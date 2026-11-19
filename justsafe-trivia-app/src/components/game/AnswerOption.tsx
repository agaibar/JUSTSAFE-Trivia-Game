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
}

// One answer tile. The letter helps group play ("I think B") and read-aloud
// ("Option A: …"); screen readers hear it as part of the name.
function AnswerOption({ letter, children, choice, result }: AnswerOptionProps) {
  const selected = choice?.checked ?? false
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          // V5.2: a round ink key, filled once chosen.
          'grid size-10 shrink-0 place-items-center rounded-full border-2 text-lg font-black transition-colors',
          !result && selected && 'border-primary bg-primary text-primary-foreground',
          !result &&
            !selected &&
            'border-ink bg-card group-hover:bg-primary group-hover:text-primary-foreground',
          result?.tone === 'correct' && 'border-success bg-success text-primary-foreground',
          result?.tone === 'learning' && 'border-learning-border bg-card text-learning',
        )}
      >
        {letter}
      </span>
      <span className="flex flex-col gap-0.5">
        {result && (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-base font-bold',
              result.tone === 'correct' ? 'text-success' : 'text-learning',
            )}
          >
            {result.tone === 'correct' && <Check aria-hidden="true" className="size-5" />}
            {result.label}
          </span>
        )}
        {/* The radio's checked state is what assistive technology announces. */}
        {selected && (
          <span aria-hidden="true" className="inline-flex items-center gap-1 text-base font-bold text-primary">
            <CircleCheck className="size-5" />
            {QUESTION_TEXT.selected}
          </span>
        )}
        <span>
          <span className="sr-only">{letter}: </span>
          {children}
        </span>
      </span>
    </>
  )

  const base =
    // 56px on short windows, 64px where there is height (never under the 44px minimum).
    'flex h-full min-h-14 w-full items-center gap-4 rounded-xl border-2 px-4 py-2.5 text-left text-lg font-semibold [@media(min-height:50rem)]:min-h-16 [@media(min-height:50rem)]:py-3'

  if (result) {
    return (
      <div
        className={cn(
          base,
          result.tone === 'correct'
            ? 'border-3 border-success-border bg-success-surface shadow-[0_3px_0_var(--success-border)]'
            : 'border-3 border-learning-border bg-learning-surface shadow-[0_3px_0_var(--learning-border)]',
        )}
      >
        {content}
      </div>
    )
  }

  // Selected: thicker primary outline, filled letter, check icon and "Selected" text,
  // so the choice never depends on colour alone. V5.2: ink outline on a hard ink edge.
  return (
    <label
      className={cn(
        base,
        'group cursor-pointer text-card-foreground transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
        'shadow-[0_3px_0_var(--ink)]',
        selected ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-ink bg-card hover:bg-primary/5',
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
    </label>
  )
}

export default AnswerOption
