import { useId, type ReactNode } from 'react'
import { ListChecks } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CategoryId } from '@/types/question'
import { GAME_MODE_TEXT } from '@/components/game/gameText'

export type SetupGameMode = 'quiz' | 'trivia'

type GameModePickerProps = {
  value: SetupGameMode
  onChange: (value: SetupGameMode) => void
  // The description of each mode for this set-up (One device says the turn rule).
  descriptions: Record<SetupGameMode, string>
  // One-sentence descriptions (Single Player, One device): on the name's row on large
  // screens, so each card is one row.
  inlineDescriptions?: boolean
  // Extra air below it (the multiplayer set-ups, 2026-11-23).
  className?: string
}

// The game mode on the set-up: Trivia is the main game, so it comes first in a large
// card; the Quiz is the alternative, in a compact row below. Both are native radios in
// one fieldset (arrow keys, screen readers); each description is part of its label.
// Selected = ink border with its hard edge (V5.2) + tint + the radio dot, never colour
// alone. Each mode has its own mark, both in ink outline and the four category colours:
// a ring of them round the gold Kit for Trivia, a checklist on them for the Quiz (a
// climate literacy quiz across the four categories, with no Kit). Large screens: the two
// side by side (Trivia first), so the options below them come higher up.
function GameModePicker({ value, onChange, descriptions, inlineDescriptions = false, className }: GameModePickerProps) {
  const name = useId()
  const legendId = `${name}-legend`
  return (
    // The legend on its own line, the two modes side by side under it on large screens
    // (2026-11-23), as every set-up group: the same hierarchy on all three set-ups.
    <fieldset className={cn('min-w-0', className)} aria-labelledby={legendId}>
      <legend id={legendId} className="mb-3 text-lg font-semibold max-lg:mb-2 lg:mb-2 h-short:lg:mb-1.5">
        {GAME_MODE_TEXT.legend}
      </legend>
      {/* Phones and tablets (mobile review, 2026-11-24): the two games side by side. */}
      <div className="flex flex-col gap-3 max-lg:grid max-lg:grid-cols-2 max-lg:gap-2 lg:grid lg:grid-cols-2">
      <ModeOption
        name={name}
        value="trivia"
        checked={value === 'trivia'}
        onChange={onChange}
        mark={<TriviaMark size="size-12 max-sm:size-10 sm:size-14 lg:size-10" />}
        label={GAME_MODE_TEXT.trivia}
        description={descriptions.trivia}
        inline={inlineDescriptions}
        primary
      />
      <ModeOption
        name={name}
        value="quiz"
        checked={value === 'quiz'}
        onChange={onChange}
        mark={<QuizMark />}
        label={GAME_MODE_TEXT.quiz}
        description={descriptions.quiz}
        inline={inlineDescriptions}
      />
      </div>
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
  // The description beside the name on large screens (a one-sentence description).
  inline?: boolean
}

function ModeOption({ name, value, checked, onChange, mark, label, description, primary, inline }: ModeOptionProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
        // Large screens (side by side, 2026-11-20): the radio, the mark and the name on one
        // row, the description under them across the card (one line fewer), a little
        // tighter, so the options below come higher up.
        'lg:grid lg:grid-cols-[auto_auto_minmax(0,1fr)] lg:items-center lg:gap-x-3 lg:gap-y-0.5 lg:px-4 lg:py-2.5',
        // A one-sentence description on the name's row: the card is one row.
        // A short window: 2px less above and below it (2026-11-23), room for the legend's line.
        inline && 'lg:grid-cols-[auto_auto_auto_minmax(0,1fr)] lg:py-2 h-short:lg:py-1.5',
        primary ? 'p-4 sm:gap-4 sm:p-5' : 'px-4 py-3',
        // Phones and tablets: a tile — the radio and the mark on top, the name under them.
        'max-lg:flex-wrap max-lg:content-start max-lg:items-center max-lg:gap-2 max-lg:p-3',
        // Narrow phones (2026-11-25): a little tighter, so the name stays on the mark's row.
        'max-sm:gap-x-1.5 max-sm:px-2.5',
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
        className={cn('mt-1 size-5 shrink-0 accent-primary focus-visible:outline-none max-lg:mt-0 lg:mt-0', primary && 'sm:mt-3 sm:max-lg:mt-0 lg:mt-0')}
      />
      {mark}
      <span className="flex min-w-0 flex-col gap-0.5 max-lg:basis-full max-sm:flex-1 max-sm:basis-auto lg:contents">
        <span className={cn('font-bold', primary ? 'text-xl max-sm:text-lg sm:text-2xl lg:text-xl' : 'text-lg lg:text-xl')}>{label}</span>
        <span
          className={cn(
            // Phones (mobile review, 2026-11-24): for screen readers only — the two names and
            // marks are enough to choose; the pre-game screen explains the game.
            'text-base text-muted-foreground max-sm:sr-only',
            inline ? 'lg:col-start-4 lg:leading-snug' : 'lg:col-span-2 lg:col-start-2',
          )}
        >
          {description}
        </span>
      </span>
    </label>
  )
}

// Trivia, the main game: the Resilience Kit. The four categories form a ring (one arc
// each, with a stop where one ends and the next begins) round its gold core; the die,
// where every turn starts, sits on the ring. Drawn on a 48 grid.
const TRIVIA_RING = { cx: 26, cy: 22, r: 12 }
const TRIVIA_ARCS: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
// Between the arcs, at 225°, 315° and 45° (the stop at 135° lies under the die).
const TRIVIA_STOPS = [
  [17.5, 13.5],
  [34.5, 13.5],
  [34.5, 30.5],
]

// Also used to tell games apart in the Profile's recent games: smaller (`size` replaces
// the default size classes) and `contained` (a margin round the drawing, so the die is
// not cut by the rounded corner at that size).
export function TriviaMark({ size = 'size-12 sm:size-14', contained = false }: { size?: string; contained?: boolean }) {
  const { cx, cy, r } = TRIVIA_RING
  return (
    <span
      aria-hidden="true"
      className={cn('grid shrink-0 overflow-hidden rounded-xl border-2 border-ink bg-ochre-surface', size)}
    >
      <svg viewBox={contained ? "-1 -3 52 52" : "0 0 48 48"} className="size-full">
        {/* The ring: an ink edge, then one arc per category in its bright tone (as in the
            worlds), starting at the die. */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--ink)" strokeWidth="9.5" />
        {TRIVIA_ARCS.map((id, i) => (
          <circle
            key={id}
            cx={cx}
            cy={cy}
            r={r}
            transform={`rotate(135 ${cx} ${cy})`}
            pathLength={4}
            fill="none"
            stroke={`var(--category-${id}-soft)`}
            strokeWidth="6.5"
            strokeDasharray="1 3"
            strokeDashoffset={-i}
          />
        ))}
        {TRIVIA_STOPS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="var(--card)" stroke="var(--ink)" strokeWidth="1.3" />
        ))}
        {/* The goal: the Kit's gold core, with a flag. */}
        <circle cx={cx} cy={cy} r="5.6" fill="var(--ochre)" stroke="var(--ink)" strokeWidth="1.7" />
        <path d="M24.5 24.8 V 19 L 28.9 20.7 L 24.5 22.2" fill="var(--card)" stroke="var(--ink)" strokeWidth="1.1" strokeLinejoin="round" />
        {/* The die: a solid piece, its hard ink edge below an opaque face (V5.2). */}
        <g transform="rotate(-12 10 37)">
          <rect x="4.5" y="31.7" width="14" height="14" rx="2.8" fill="var(--ink)" />
          <rect x="3" y="30" width="14" height="14" rx="2.8" fill="var(--card)" stroke="var(--ink)" strokeWidth="1.8" />
          <circle cx="6.8" cy="33.8" r="1.4" fill="var(--ink)" />
          <circle cx="10" cy="37" r="1.4" fill="var(--ink)" />
          <circle cx="13.2" cy="40.2" r="1.4" fill="var(--ink)" />
        </g>
      </svg>
    </span>
  )
}

// The Quiz: its checklist on the four category colours (their bright tones, as in the
// Trivia mark), outlined in ink.
export function QuizMark({ size = 'size-10' }: { size?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative grid shrink-0 grid-cols-2 overflow-hidden rounded-xl border-2 border-ink', size)}
    >
      <span className="bg-cs-soft" />
      <span className="bg-ew-soft" />
      <span className="bg-cj-soft" />
      <span className="bg-di-soft" />
      {/* The checklist in proportion to the mark, so the four colours show at every
          size (a fixed circle covered them in small marks). */}
      <span className="absolute inset-0 m-auto grid size-[60%] place-items-center rounded-full bg-card text-foreground">
        <ListChecks className="size-[70%]" />
      </span>
    </span>
  )
}

export default GameModePicker
