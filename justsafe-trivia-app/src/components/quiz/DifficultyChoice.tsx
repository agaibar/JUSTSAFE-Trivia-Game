import { useId } from 'react'
import { Check } from 'lucide-react'
import { BOTH_DIFFICULTIES_BUTTON, DIFFICULTY_LABELS, SETUP_TEXT } from '@/components/quiz/quizText'
import { DIFFICULTY_LEVELS, levelsOf, toggleLevel } from '@/components/quiz/difficulty'
import { cn } from '@/lib/utils'
import type { QuizDifficulty } from '@/types/quiz'

type DifficultyChoiceProps = {
  value: QuizDifficulty
  onChange: (value: QuizDifficulty) => void
}

// The two difficulties as native checkboxes on large tiles (one or both can be played),
// and "Both" as a smaller secondary action that ticks the two. Unticking the only ticked
// level does nothing: at least one is always played. Checked state is carried by the box,
// the ink border and its hard edge, never by colour alone; "Both" says it is on with
// aria-pressed and a check mark.
function DifficultyChoice({ value, onChange }: DifficultyChoiceProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const levels = levelsOf(value)
  const both = levels.length === 2

  return (
    <fieldset className="flex min-w-0 flex-col gap-3" aria-describedby={hintId}>
      <legend className="text-lg font-semibold">{SETUP_TEXT.difficulty}</legend>
      <p id={hintId} className="text-base text-muted-foreground">
        {SETUP_TEXT.difficultyHint}
      </p>
      {/* Laid out by the room there is, not by device: a level's tile is never narrower
          than "Challenge" at the current text size (em, which grows with the text-size
          setting; rem for the box, checkbox and padding). The two levels side by side
          while two such tiles fit, else one above the other; "Both" after them, smaller,
          on their row when it fits, else centred below. */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="grid min-w-0 grow basis-[calc(2_*_(4.25rem_+_4.9em)_+_0.75rem)] grid-cols-[repeat(auto-fit,minmax(min(100%,calc(4.25rem_+_4.9em)),1fr))] gap-3">
          {DIFFICULTY_LEVELS.map((level) => {
            const checked = levels.includes(level)
            return (
              <label
                key={level}
                className={cn(
                  'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                  checked ? 'border-ink font-semibold shadow-[0_3px_0_var(--ink)]' : 'border-input hover:bg-muted',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onChange(toggleLevel(value, level))}
                  className="size-5 shrink-0 accent-primary focus-visible:outline-none"
                />
                <span className="min-w-0 [overflow-wrap:anywhere]">{DIFFICULTY_LABELS[level]}</span>
              </label>
            )
          })}
        </div>
        <button
          type="button"
          aria-pressed={both}
          onClick={() => onChange(both ? 'basic' : 'both')}
          className={cn(
            'inline-flex min-h-11 max-w-full flex-none items-center justify-center gap-2 rounded-full border-2 px-5 text-base',
            'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
            both ? 'border-ink bg-muted font-semibold' : 'border-dashed border-input bg-card hover:bg-muted',
          )}
        >
          {both && <Check aria-hidden="true" className="size-4 shrink-0" />}
          {BOTH_DIFFICULTIES_BUTTON}
        </button>
      </div>
    </fieldset>
  )
}

export default DifficultyChoice
