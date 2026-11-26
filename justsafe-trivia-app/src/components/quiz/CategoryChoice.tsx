import { useId } from 'react'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { INLINE_HINT } from '@/components/accessibility/inlineHint'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import { SETUP_TEXT } from '@/components/quiz/quizText'

type CategoryChoiceProps = {
  categories: Category[]
  selected: CategoryId[]
  onChange: (selected: CategoryId[]) => void
  // Shown (and announced through the live summary) when nothing is selected.
  error?: string | null
  // The set-ups give the categories their full width from 1280px: the four in one row.
  inRow?: boolean
  // The hint on the legend's row on large screens (the set-ups).
  inlineHint?: boolean
}

// Native checkboxes shown as large V5.2 tiles, each with its category icon on its
// category colour. Checked state is carried by the box, the ink border and its hard
// edge, never by colour alone.
function CategoryChoice({ categories, selected, onChange, error, inRow = false, inlineHint = false }: CategoryChoiceProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const legendId = `${id}-legend`
  const errorId = `${id}-error`

  const toggle = (categoryId: CategoryId) =>
    onChange(
      selected.includes(categoryId)
        ? selected.filter((c) => c !== categoryId)
        : // Keep the content order, whatever the clicking order.
          categories.map((c) => c.id).filter((c) => c === categoryId || selected.includes(c)),
    )

  return (
    <fieldset
      // min-w-0: a fieldset never shrinks below its content by default; long names
      // must wrap at large text sizes instead of overflowing the screen.
      className={cn('flex min-w-0 flex-col gap-3 max-sm:gap-2', inlineHint && INLINE_HINT.fieldset)}
      aria-labelledby={legendId}
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
    >
      <legend id={legendId} className={cn('text-lg font-semibold', inlineHint && INLINE_HINT.legend)}>
        {SETUP_TEXT.categories}
      </legend>
      {/* Phones (mobile review, 2026-11-24): for screen readers only (the checkboxes say it). */}
      <p id={hintId} className={cn('text-base text-muted-foreground max-sm:sr-only', inlineHint && INLINE_HINT.hint)}>
        {SETUP_TEXT.categoriesHint}
      </p>
      {/* minmax(0, 1fr): tiles may shrink, so the page never scrolls sideways. Two
          columns on wide screens at the standard text size only (four with `inRow`, from
          1280px). */}
      <div
        className={cn(
          // Phones (standard text): two by two, as tall as each other.
          'grid grid-cols-[minmax(0,1fr)] gap-3 max-sm:standard-text:auto-rows-fr max-sm:standard-text:grid-cols-2 max-sm:gap-2 md:standard-text:grid-cols-2',
          inRow && 'xl:gap-2 xl:standard-text:grid-cols-4',
          inlineHint && INLINE_HINT.content,
        )}
      >
        {categories.map((category) => {
          const checked = selected.includes(category.id)
          const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
          const colors = CATEGORY_COLORS[category.id] ?? FALLBACK_CATEGORY_COLORS
          return (
            <label
              key={category.id}
              className={cn(
                // Large screens (half of the set-up's options): a little tighter, so a name
                // fits on one line.
                'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring max-sm:min-h-12 max-sm:gap-2 max-sm:px-2.5 max-sm:leading-snug lg:min-h-14 lg:gap-2 lg:px-3',
                checked ? 'border-ink font-semibold shadow-[0_3px_0_var(--ink)]' : 'border-input hover:bg-muted',
                // In a row (set-ups from 1280px): 48px tiles, a little tighter, so a name stays on
                // one line in a quarter of a laptop's width.
                inRow && 'xl:min-h-12 xl:gap-1 xl:px-2',
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(category.id)}
                className="size-5 shrink-0 accent-primary focus-visible:outline-none"
              />
              <span
                aria-hidden="true"
                className={cn('grid size-10 shrink-0 place-items-center rounded-full text-white max-sm:size-8 lg:size-8', inRow && 'xl:size-7', colors.band)}
              >
                <Icon className="size-5" />
              </span>
              {/* Words break only when one cannot fit on its own (hyphenated, never in an
                  arbitrary place: "Disinformation" stays whole). */}
              <span className="min-w-0 flex-1 break-words hyphens-auto lg:text-base">{category.name}</span>
            </label>
          )
        })}
      </div>
      {error && (
        <p id={errorId} className={cn('font-semibold text-learning', inlineHint && INLINE_HINT.content)}>
          {error}
        </p>
      )}
    </fieldset>
  )
}

export default CategoryChoice
