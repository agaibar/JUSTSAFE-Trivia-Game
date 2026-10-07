import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type Option<T extends string> = {
  value: T
  label: string
  // Optional visual preview shown before the label (e.g. "Aa" at that size).
  preview?: ReactNode
}

type OptionGroupProps<T extends string> = {
  legend: string
  hint?: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

// A labelled set of native radio buttons, shown as large tiles. Native radios keep
// keyboard (arrow keys) and screen-reader behaviour standard; the visible radio dot
// and the thicker border mean the choice never depends on colour alone.
function OptionGroup<T extends string>({ legend, hint, options, value, onChange }: OptionGroupProps<T>) {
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
      {/* Off/On pairs sit side by side; longer lists stay a single, easy-to-scan column. */}
      <div className={cn('grid gap-3', options.length === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
        {options.map((option) => {
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={cn(
                'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                checked ? 'border-primary font-semibold' : 'border-input',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="size-5 shrink-0 accent-primary focus-visible:outline-none"
              />
              {option.preview}
              <span>{option.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export default OptionGroup
