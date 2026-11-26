import { useContext, useId, type ReactNode } from 'react'
import { AccessibilityContext } from '@/accessibility/accessibilityContext'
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
  // The hint for screen readers only on phones (the set-ups' time, mobile review
  // 2026-11-24): the slider and its marks say it.
  hintPhoneHidden?: boolean
  steps: SliderStep<T>[]
  value: T
  onChange: (value: T) => void
  // Decorative symbols at both ends (e.g. a small and a large "A").
  start: ReactNode
  end: ReactNode
  // 'buttons': one button per value. By default, the player's choice (Accessibility:
  // Controls for values); a slider outside the accessibility provider.
  mode?: 'slider' | 'buttons'
}

// A setting with a few ordered values, shown as a slider. A native range input keeps
// keyboard (arrows, Home, End) and screen-reader behaviour standard; aria-valuetext says
// the value in words. The current value is also written beside the label, and each mark
// under the track can be pressed directly (a large touch target), so nobody has to drag.
//
// With "Controls for values: Buttons" (settings.simpleControls) the same steps are one
// button each instead (StepButtons): same values, same words, one press. Every StepSlider
// follows that setting, so a new one gets it too.
function StepSlider<T extends string>(props: StepSliderProps<T>) {
  const simple = useContext(AccessibilityContext)?.settings.simpleControls ?? false
  const mode = props.mode ?? (simple ? 'buttons' : 'slider')
  return mode === 'buttons' ? <StepButtons {...props} /> : <Slider {...props} />
}

function Slider<T extends string>({ label, hint, hintPhoneHidden, steps, value, onChange, start, end }: StepSliderProps<T>) {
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
        <p id={hintId} className={cn('text-base text-muted-foreground', hintPhoneHidden && 'max-sm:sr-only')}>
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
                // One line each ("No limit" never splits into two).
                className={cn(
                  // Large screens: lower (pointer shortcuts; the slider is the control).
                  'min-h-11 min-w-11 rounded-md px-1 text-sm whitespace-nowrap lg:min-h-8',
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

// The values as a row of native radio buttons shown as large tiles (as OptionGroup): Tab
// reaches the group, the arrow keys move between values, and the choice is said with its
// full words ("30 seconds"); the short mark ("30 s") is what is shown.
function StepButtons<T extends string>({ label, hint, steps, value, onChange }: StepSliderProps<T>) {
  const name = useId()
  const hintId = `${name}-hint`
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={hint ? hintId : undefined}>
      <legend className="mb-2 text-lg font-semibold">{label}</legend>
      {hint && (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2">
        {steps.map((step) => {
          const checked = step.value === value
          return (
            <label
              key={step.value}
              className={cn(
                'flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-2 py-1.5 text-center leading-tight transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                checked
                  ? 'border-primary bg-primary text-primary-foreground font-bold'
                  : 'border-input bg-card font-semibold hover:border-primary hover:bg-primary/10',
              )}
            >
              <input
                type="radio"
                name={name}
                value={step.value}
                checked={checked}
                onChange={() => onChange(step.value)}
                className="sr-only"
              />
              <span aria-hidden="true">{step.mark ?? step.label}</span>
              <span className="sr-only">{step.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export default StepSlider
