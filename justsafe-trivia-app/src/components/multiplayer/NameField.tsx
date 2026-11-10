import { useId } from 'react'
import { NAME_MAX_LENGTH } from '@/components/quiz/playerNames'
import { ROOM_TEXT } from '@/multiplayer/lobbyText'

type NameFieldProps = {
  value: string
  onChange: (value: string) => void
  hint?: string
}

// "Your name" for a room. Any name is fine — two players may both be "María": the room
// tells them apart ("María (A)", "María (B)").
function NameField({ value, onChange, hint }: NameFieldProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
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
        className="min-h-12 w-full max-w-md rounded-xl border-2 border-input bg-card px-4 py-2 text-lg outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </div>
  )
}

export default NameField
