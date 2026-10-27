import { useId, type InputHTMLAttributes, type Ref } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  label: string
  hint?: string
  error?: string
  onChange: (value: string) => void
  inputRef?: Ref<HTMLInputElement>
  // Classes for the input itself (e.g. a narrow year field), not the whole block.
  inputClassName?: string
}

// A labelled text input for the account forms: the hint and the error are read with the
// field (aria-describedby), an error is marked (aria-invalid) and said with an icon and
// words, never colour alone. Same look as the set-up's name fields.
function TextField({ label, hint, error, onChange, inputRef, className, inputClassName, ...input }: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-base font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <input
        id={id}
        ref={inputRef}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'min-h-12 w-full rounded-xl border-2 bg-card px-4 py-2 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
          error ? 'border-destructive' : 'border-input',
          inputClassName,
        )}
        {...input}
      />
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-base font-semibold text-destructive">
          <CircleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

export default TextField
