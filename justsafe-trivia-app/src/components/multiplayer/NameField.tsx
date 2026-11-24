import { useId } from 'react'
import { NAME_MAX_LENGTH } from '@/components/quiz/playerNames'
import { cn } from '@/lib/utils'
import { ROOM_TEXT } from '@/multiplayer/lobbyText'

type NameFieldProps = {
  value: string
  onChange: (value: string) => void
  hint?: string
  // The hint on the label's row on large screens (Create room; Join keeps its layout).
  inlineHint?: boolean
}

// "Your name" for a room. Any name is fine — two players may both be "María": the room
// tells them apart ("María (A)", "María (B)").
function NameField({ value, onChange, hint, inlineHint = false }: NameFieldProps) {
  const id = useId()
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
        id={id}
        type="text"
        value={value}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="nickname"
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'min-h-12 w-full max-w-md rounded-xl border-2 border-input bg-card px-4 py-2 text-lg outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
          inlineHint && 'lg:basis-full',
        )}
      />
    </div>
  )
}

export default NameField
