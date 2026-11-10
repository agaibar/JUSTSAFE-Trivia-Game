import { useId } from 'react'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import { SETUP_TEXT } from '@/components/quiz/quizText'

type CategoryChoiceProps = {
  categories: Category[]
  selected: CategoryId[]
  onChange: (selected: CategoryId[]) => void
  // Shown (and announced through the live summary) when nothing is selected.
  error?: string | null
}

// Native checkboxes shown as large V5.2 tiles, each with its category icon on its
// category colour. Checked state is carried by the box, the ink border and its hard
// edge, never by colour alone.
function CategoryChoice({ categories, selected, onChange, error }: CategoryChoiceProps) {
  const id = useId()
  const hintId = `${id}-hint`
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
      className="flex min-w-0 flex-col gap-3"
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
    >
      <legend className="text-lg font-semibold">{SETUP_TEXT.categories}</legend>
      <p id={hintId} className="text-base text-muted-foreground">
        {SETUP_TEXT.categoriesHint}
      </p>
      {/* minmax(0, 1fr): tiles may shrink, so the page never scrolls sideways. Two
          columns on wide screens at the standard text size only. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:standard-text:grid-cols-2">
        {categories.map((category) => {
          const checked = selected.includes(category.id)
          const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
          const colors = CATEGORY_COLORS[category.id] ?? FALLBACK_CATEGORY_COLORS
          return (
            <label
              key={category.id}
              className={cn(
                'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                checked ? 'border-ink font-semibold shadow-[0_3px_0_var(--ink)]' : 'border-input hover:bg-muted',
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
                className={cn('grid size-10 shrink-0 place-items-center rounded-full text-white', colors.band)}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{category.name}</span>
            </label>
          )
        })}
      </div>
      {error && (
        <p id={errorId} className="font-semibold text-learning">
          {error}
        </p>
      )}
    </fieldset>
  )
}

export default CategoryChoice
