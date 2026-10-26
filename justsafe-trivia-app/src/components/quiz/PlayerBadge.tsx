import { cn } from '@/lib/utils'

type PlayerBadgeProps = {
  // 1-based player number.
  number: number
  active?: boolean
  className?: string
}

// Player identity: the player's number in a circle, next to their name. No colours or
// avatars: the number and the name identify the player. Decorative for screen readers,
// which hear the name (and "Player n" when the name is custom).
function PlayerBadge({ number, active = false, className }: PlayerBadgeProps) {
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
