import { useId, type ReactNode } from 'react'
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
// Selected = ink border with its hard edge (V5.2) + tint + the radio dot, never colour
// alone. Each mode has its own mark: the die for Trivia, the four category colours for
// the Quiz (a climate literacy quiz across the four categories, with no Kit).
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
        mark={<TriviaMark />}
        label="Trivia"
        description={descriptions.trivia}
        primary
      />
      <ModeOption
        name={name}
        value="quiz"
        checked={value === 'quiz'}
        onChange={onChange}
        mark={<QuizMark />}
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
  mark: ReactNode
  label: string
  description: string
  // The main game: a larger card with a filled icon.
  primary?: boolean
}

function ModeOption({ name, value, checked, onChange, mark, label, description, primary }: ModeOptionProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
        primary ? 'p-4 sm:gap-4 sm:p-5' : 'px-4 py-3',
        checked
          ? 'border-ink bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] shadow-[0_4px_0_var(--ink)]'
          : 'border-input hover:bg-muted',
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
      {mark}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn('font-bold', primary ? 'text-xl sm:text-2xl' : 'text-lg')}>{label}</span>
        <span className="text-base text-muted-foreground">{description}</span>
      </span>
    </label>
  )
}

// Trivia, the main game: the die on ink.
function TriviaMark() {
  return (
    <span
      aria-hidden="true"
      className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground sm:size-14"
    >
      <Dices className="size-7 sm:size-8" />
    </span>
  )
}

// The Quiz: its checklist on the four category colours, outlined in ink.
function QuizMark() {
  return (
    <span
      aria-hidden="true"
      className="relative grid size-10 shrink-0 grid-cols-2 overflow-hidden rounded-xl border-2 border-ink"
    >
      <span className="bg-cs" />
      <span className="bg-ew" />
      <span className="bg-cj" />
      <span className="bg-di" />
      <span className="absolute inset-0 m-auto grid size-6 place-items-center rounded-full bg-card text-foreground">
        <ListChecks className="size-4" />
      </span>
    </span>
  )
}

export default GameModePicker
