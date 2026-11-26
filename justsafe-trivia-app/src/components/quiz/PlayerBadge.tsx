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
  // Phones and tablets (mobile review, 2026-11-24): the player's initial inside their colour
  // circle (playerInitials). Below 1024px only: desktop keeps the plain circle.
  label?: string
  className?: string
}

// Player identity, next to their name: on One device the circle of the player's colour,
// drawn for the game; without a colour (several devices, the set-up's fields, a past
// game) their number in a circle. Decorative for screen readers, which hear the name
// (and "Player n" when the name is custom); never the only cue, the name is always beside.
function PlayerBadge({ number, color, active = false, label, className }: PlayerBadgeProps) {
  if (color)
    return (
      <span
        aria-hidden="true"
        data-player-color={color}
        className={cn(
          'block size-8 shrink-0 rounded-full border-2 border-ink',
          // White on the player colours: 4.5–5.7:1, bold.
          label && 'max-lg:grid max-lg:place-items-center max-lg:text-[0.8125rem] max-lg:leading-none max-lg:font-extrabold max-lg:tracking-tight max-lg:text-white',
          COLOR_CLASSES[color],
          className,
        )}
      >
        {label && <span className="lg:hidden">{label}</span>}
      </span>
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
      {label ? (
        <>
          <span className="text-[0.8125rem] leading-none font-extrabold tracking-tight lg:hidden">{label}</span>
          <span className="max-lg:hidden">{number}</span>
        </>
      ) : (
        number
      )}
    </span>
  )
}

export default PlayerBadge
