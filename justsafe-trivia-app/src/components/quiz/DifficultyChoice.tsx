import { useId } from 'react'
import { INLINE_HINT } from '@/components/accessibility/inlineHint'
import { DIFFICULTY_LABELS, SETUP_TEXT } from '@/components/quiz/quizText'
import { DIFFICULTY_LEVELS, levelsOf, toggleLevel } from '@/components/quiz/difficulty'
import { cn } from '@/lib/utils'
import type { QuizDifficulty } from '@/types/quiz'

type DifficultyChoiceProps = {
  value: QuizDifficulty
  onChange: (value: QuizDifficulty) => void
  // The hint on the legend's row on large screens (the set-ups).
  inlineHint?: boolean
}

// The two difficulties as native checkboxes on large tiles: one or both can be played,
// ticking both is playing both (2026-11-20: no separate "Both" control). Unticking the
// only ticked level does nothing: at least one is always played. Checked state is carried
// by the box, the ink border and its hard edge, never by colour alone.
function DifficultyChoice({ value, onChange, inlineHint = false }: DifficultyChoiceProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const legendId = `${id}-legend`
  const levels = levelsOf(value)

  return (
    <fieldset
      className={cn('flex min-w-0 flex-col gap-3 max-sm:gap-2', inlineHint && INLINE_HINT.fieldset)}
      aria-labelledby={legendId}
      aria-describedby={hintId}
    >
      <legend id={legendId} className={cn('text-lg font-semibold', inlineHint && INLINE_HINT.legend)}>
        {SETUP_TEXT.difficulty}
      </legend>
      {/* Phones (mobile review, 2026-11-24): for screen readers only (the checkboxes say it). */}
      <p id={hintId} className={cn('text-base text-muted-foreground max-sm:sr-only', inlineHint && INLINE_HINT.hint)}>
        {SETUP_TEXT.difficultyHint}
      </p>
      {/* Laid out by the room there is, not by device: a level's tile is never narrower
          than "Challenge" at the current text size (em, which grows with the text-size
          setting; rem for the box, checkbox and padding). The two levels side by side
          while two such tiles fit, else one above the other. */}
      <div
        className={cn(
          'grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,calc(4.25rem_+_4.9em)),1fr))] gap-3',
          // Phones (2026-11-25): lower, tighter tiles, so the two levels share a row on a 360px
          // phone too (still one above the other with larger text).
          'max-sm:grid-cols-[repeat(auto-fit,minmax(min(100%,calc(3rem_+_4.9em)),1fr))] max-sm:gap-2',
          inlineHint && INLINE_HINT.content,
        )}
      >
        {DIFFICULTY_LEVELS.map((level) => {
          const checked = levels.includes(level)
          return (
            <label
              key={level}
              className={cn(
                'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 max-sm:min-h-12 max-sm:gap-2 max-sm:px-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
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
    </fieldset>
  )
}

export default DifficultyChoice
