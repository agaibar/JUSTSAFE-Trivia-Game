import type { ReactNode } from 'react'

type AnswerOptionProps = {
  letter: string
  children: ReactNode
  onSelect: () => void
}

// One answer tile. The letter helps group play ("I think B") and a future
// read-aloud ("Option A: …"); screen readers hear it as part of the name.
function AnswerOption({ letter, children, onSelect }: AnswerOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex h-full min-h-16 w-full items-center gap-4 rounded-xl border-2 border-input bg-card px-4 py-3 text-left text-lg font-medium text-card-foreground transition-colors hover:border-primary hover:bg-primary/5 active:translate-y-px"
    >
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-lg border-2 border-input bg-secondary text-lg font-bold transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
      >
        {letter}
      </span>
      <span>
        <span className="sr-only">{letter}: </span>
        {children}
      </span>
    </button>
  )
}

export default AnswerOption
