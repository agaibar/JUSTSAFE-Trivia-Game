import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type SliderStep<T extends string> = {
  value: T
  // Said by screen readers and shown as the current value, e.g. "Large", "1× Normal".
  label: string
  // Under the track (short), e.g. "1×". Defaults to the label.
  mark?: string
}

type StepSliderProps<T extends string> = {
  label: string
  hint?: string
  steps: SliderStep<T>[]
  value: T
  onChange: (value: T) => void
  // Decorative symbols at both ends (e.g. a small and a large "A").
  start: ReactNode
  end: ReactNode
}

// A setting with a few ordered values, shown as a slider. A native range input keeps
// keyboard (arrows, Home, End) and screen-reader behaviour standard; aria-valuetext says
// the value in words. The current value is also written beside the label, and each mark
// under the track can be pressed directly (a large touch target), so nobody has to drag.
function StepSlider<T extends string>({ label, hint, steps, value, onChange, start, end }: StepSliderProps<T>) {
  const id = useId()
  const hintId = `${id}-hint`
  const index = Math.max(
    0,
    steps.findIndex((s) => s.value === value),
  )
  const current = steps[index]

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <label htmlFor={id} className="text-lg font-semibold">
          {label}
        </label>
        {/* The value in words, visible (screen readers get it from the slider). */}
        <span aria-hidden="true" className="rounded-full bg-primary/10 px-3 py-0.5 text-base font-bold text-primary">
          {current.label}
        </span>
      </div>
      {hint && (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex w-8 shrink-0 justify-center text-muted-foreground">
          {start}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <input
            id={id}
            type="range"
            min={0}
            max={steps.length - 1}
            step={1}
            value={index}
            aria-valuetext={current.label}
            aria-describedby={hint ? hintId : undefined}
            onChange={(e) => onChange(steps[Number(e.target.value)].value)}
            className="step-slider w-full"
          />
          {/* The marks: a picture of the positions, each one pressable (the slider is the
              control for keyboard and screen readers). */}
          <div aria-hidden="true" className="flex justify-between">
            {steps.map((step, i) => (
              <button
                key={step.value}
                type="button"
                tabIndex={-1}
                onClick={() => onChange(step.value)}
                className={cn(
                  'min-h-11 min-w-11 rounded-md px-1 text-sm',
                  i === index ? 'font-bold text-primary' : 'text-muted-foreground',
                )}
              >
                {step.mark ?? step.label}
              </button>
            ))}
          </div>
        </div>
        <span aria-hidden="true" className="flex w-8 shrink-0 justify-center text-muted-foreground">
          {end}
        </span>
      </div>
    </div>
  )
}

export default StepSlider
