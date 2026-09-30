import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type AnswerResult = {
  tone: 'correct' | 'learning'
  label: string
}

type AnswerOptionProps = {
  letter: string
  children: ReactNode
  // Interactive mode: the tile is a button.
  onSelect?: () => void
  // Result mode (feedback recap): a static tile with a text label.
  result?: AnswerResult
}

// One answer tile. The letter helps group play ("I think B") and a future
// read-aloud ("Option A: …"); screen readers hear it as part of the name.
function AnswerOption({ letter, children, onSelect, result }: AnswerOptionProps) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-lg border-2 text-lg font-bold transition-colors',
          !result &&
            'border-input bg-secondary group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground',
          result?.tone === 'correct' && 'border-success-border bg-card text-success',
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
        <span>
          <span className="sr-only">{letter}: </span>
          {children}
        </span>
      </span>
    </>
  )

  const base =
    'flex h-full min-h-16 w-full items-center gap-4 rounded-xl border-2 px-4 py-3 text-left text-lg font-medium'

  if (result) {
    return (
      <div
        className={cn(
          base,
          result.tone === 'correct'
            ? 'border-success-border bg-success-surface'
            : 'border-learning-border bg-learning-surface',
        )}
      >
        {content}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        base,
        'group border-input bg-card text-card-foreground transition-colors hover:border-primary hover:bg-primary/5 active:translate-y-px',
      )}
    >
      {content}
    </button>
  )
}

export default AnswerOption
