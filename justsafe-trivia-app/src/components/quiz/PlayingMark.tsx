import { Play } from 'lucide-react'
import { cn } from '@/lib/utils'

// The player whose turn it is (One device, 2026-11-24): a play icon in a gold disc, so it
// is seen at a glance beside the name. Gold is the system's accent no player colour uses
// (blue, green, pink, purple), so it never competes with the player's own circle; ink on
// it reaches 6.8:1. Decorative: the words "Playing now" (aria-current) say it.
function PlayingMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-playing-mark=""
      className={cn('grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-reward text-ink', className)}
    >
      <Play className="size-3.5 translate-x-px fill-current" />
    </span>
  )
}

export default PlayingMark
