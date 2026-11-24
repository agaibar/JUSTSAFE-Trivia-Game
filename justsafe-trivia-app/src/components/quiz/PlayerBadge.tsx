import { cn } from '@/lib/utils'
import type { PlayerColor } from '@/types/quiz'

// The four identity colours: the category hues a step lighter (index.css --player-*),
// written in full so Tailwind finds them.
const COLOR_CLASSES: Record<PlayerColor, string> = {
  blue: 'bg-player-blue',
  green: 'bg-player-green',
  pink: 'bg-player-pink',
  purple: 'bg-player-purple',
}

type PlayerBadgeProps = {
  // 1-based player number (shown when the player has no colour).
  number: number
  // The player's identity colour for this game (One device, 2026-11-24): a circle of that
  // colour, without the number.
  color?: PlayerColor
  active?: boolean
  className?: string
}

// Player identity, next to their name: on One device the circle of the player's colour,
// drawn for the game; without a colour (several devices, the set-up's fields, a past
// game) their number in a circle. Decorative for screen readers, which hear the name
// (and "Player n" when the name is custom); never the only cue, the name is always beside.
function PlayerBadge({ number, color, active = false, className }: PlayerBadgeProps) {
  if (color)
    return (
      <span
        aria-hidden="true"
        data-player-color={color}
        className={cn('block size-8 shrink-0 rounded-full border-2 border-ink', COLOR_CLASSES[color], className)}
      />
    )
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full border-2 text-base font-bold',
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card text-foreground',
        className,
      )}
    >
      {number}
    </span>
  )
}

export default PlayerBadge
