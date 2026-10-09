import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type Option<T extends string> = {
  value: T
  label: string
  // Optional visual preview shown before the label (e.g. "Aa" at that size).
  preview?: ReactNode
  // Visible but not selectable yet; `note` says why (e.g. "Coming soon").
  disabled?: boolean
  note?: string
}

type OptionGroupProps<T extends string> = {
  legend: string
  hint?: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  // Short options (e.g. numbers) side by side; by default Off/On pairs sit side by
  // side and longer lists stay a single, easy-to-scan column.
  columns?: 1 | 2 | 3 | 4
}

const GRID_COLUMNS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' } as const

// A labelled set of native radio buttons, shown as large tiles. Native radios keep
// keyboard (arrow keys) and screen-reader behaviour standard; the visible radio dot
// and the thicker border mean the choice never depends on colour alone.
function OptionGroup<T extends string>({
  legend,
  hint,
  options,
  value,
  onChange,
  columns = options.length === 2 ? 2 : 1,
}: OptionGroupProps<T>) {
  const name = useId()
  const hintId = `${name}-hint`

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={hint ? hintId : undefined}>
      <legend className="text-lg font-semibold">{legend}</legend>
      {hint && (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <div className={cn('grid gap-3', GRID_COLUMNS[columns], columns > 2 && 'gap-2')}>
        {options.map((option) => {
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={cn(
                'flex min-h-14 items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                // Narrow tiles in a row of 3–4: centred, tighter padding.
                columns > 2 && 'justify-center gap-2 px-2',
                option.disabled
                  ? 'cursor-not-allowed border-dashed border-input bg-muted text-muted-foreground'
                  : 'cursor-pointer',
                checked ? 'border-primary font-semibold' : 'border-input',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="size-5 shrink-0 accent-primary focus-visible:outline-none"
              />
              {option.preview}
              <span className="flex flex-wrap items-baseline gap-x-2">
                {option.label}
                {/* Part of the label, so screen readers hear why it is unavailable. */}
                {option.note && <span className="text-base font-semibold">{option.note}</span>}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export default OptionGroup
