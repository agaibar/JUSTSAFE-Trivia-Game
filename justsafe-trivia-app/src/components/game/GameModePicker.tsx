import { useId, type ComponentType } from 'react'
import { Dices, ListChecks } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SetupGameMode = 'quiz' | 'trivia'

type GameModePickerProps = {
  value: SetupGameMode
  onChange: (value: SetupGameMode) => void
  // The description of each mode for this set-up (One device says the turn rule).
  descriptions: Record<SetupGameMode, string>
}

// The game mode on the set-up: Trivia is the main game, so it comes first in a large
// card; the Quiz is the alternative, in a compact row below. Both are native radios in
// one fieldset (arrow keys, screen readers); each description is part of its label.
// Selected = thick border + tint + the radio dot, never colour alone.
function GameModePicker({ value, onChange, descriptions }: GameModePickerProps) {
  const name = useId()
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-lg font-semibold">Game mode</legend>
      <ModeOption
        name={name}
        value="trivia"
        checked={value === 'trivia'}
        onChange={onChange}
        icon={Dices}
        label="Trivia"
        description={descriptions.trivia}
        primary
      />
      <ModeOption
        name={name}
        value="quiz"
        checked={value === 'quiz'}
        onChange={onChange}
        icon={ListChecks}
        label="Quiz"
        description={descriptions.quiz}
      />
    </fieldset>
  )
}

type ModeOptionProps = {
  name: string
  value: SetupGameMode
  checked: boolean
  onChange: (value: SetupGameMode) => void
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
  label: string
  description: string
  // The main game: a larger card with a filled icon.
  primary?: boolean
}

function ModeOption({ name, value, checked, onChange, icon: Icon, label, description, primary }: ModeOptionProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
        primary ? 'p-4 sm:gap-4 sm:p-5' : 'px-4 py-3',
        checked ? 'border-primary bg-primary/5 ring-2 ring-primary/25' : 'border-input hover:bg-muted',
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className={cn('mt-1 size-5 shrink-0 accent-primary focus-visible:outline-none', primary && 'sm:mt-3')}
      />
      <span
        aria-hidden="true"
        className={cn(
          'grid shrink-0 place-items-center rounded-xl',
          primary ? 'size-12 bg-primary text-primary-foreground sm:size-14' : 'size-9 bg-muted text-muted-foreground',
        )}
      >
        <Icon className={primary ? 'size-7 sm:size-8' : 'size-5'} />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn('font-bold', primary ? 'text-xl sm:text-2xl' : 'text-lg')}>{label}</span>
        <span className="text-base text-muted-foreground">{description}</span>
      </span>
    </label>
  )
}

export default GameModePicker
