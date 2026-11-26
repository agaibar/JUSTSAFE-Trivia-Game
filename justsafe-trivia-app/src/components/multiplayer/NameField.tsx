import { forwardRef, useId } from 'react'
import { CircleAlert } from 'lucide-react'
import { NAME_MAX_LENGTH } from '@/components/quiz/playerNames'
import { cn } from '@/lib/utils'
import { ROOM_TEXT } from '@/multiplayer/lobbyText'

type NameFieldProps = {
  value: string
  onChange: (value: string) => void
  hint?: string
  // The hint on the label's row on large screens (Create room; Join keeps its layout).
  inlineHint?: boolean
  // Phones and tablets (2026-11-25): what is wrong with the name, in red under the field,
  // once the player has tried to go on without one (Create room). From 1024px the form says
  // it beside its button, as before.
  error?: string | null
}

// "Your name" for a room. Any name is fine — two players may both be "María": the room
// tells them apart ("María (A)", "María (B)").
const NameField = forwardRef<HTMLInputElement, NameFieldProps>(function NameField(
  { value, onChange, hint, inlineHint = false, error = null },
  ref,
) {
  const id = useId()
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className={cn('flex flex-col gap-1', inlineHint && 'lg:flex-row lg:flex-wrap lg:items-baseline lg:gap-x-3 lg:gap-y-2')}>
      <label htmlFor={id} className="text-lg font-semibold">
        {ROOM_TEXT.yourName}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <input
        ref={ref}
        id={id}
        type="text"
        value={value}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="nickname"
        aria-describedby={described || undefined}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'min-h-12 w-full max-w-md rounded-xl border-2 border-input bg-card px-4 py-2 text-lg outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
          inlineHint && 'lg:basis-full',
          error && 'max-lg:border-destructive',
        )}
      />
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 font-semibold text-destructive lg:hidden">
          <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
})

export default NameField
