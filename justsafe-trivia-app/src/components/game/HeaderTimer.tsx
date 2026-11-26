import { Timer } from 'lucide-react'
import { timeLeftText } from '@/components/game/timeText'
import { cn } from '@/lib/utils'

// Phones and tablets (2026-11-25): the time left on the question's own header, beside its
// Listen ("⏱ 25 s"), so it never takes a line nor pushes the question or its answers down.
// From 1024px the time stays beside the answers (QuestionView's TimeLeft). Screen readers
// hear it at 30, 10 and 5 seconds (TimeAnnouncer); here it is in words too.
function HeaderTimer({ seconds, className }: { seconds: number | null; className?: string }) {
  if (seconds === null) return null
  return (
    <p
      className={cn(
        'flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-card px-2 py-0.5 text-base font-bold whitespace-nowrap text-foreground tabular-nums max-sm:gap-0.5 max-sm:px-1 lg:hidden',
        seconds <= 5 && 'border-learning-border text-learning',
        className,
      )}
    >
      <Timer aria-hidden="true" className="size-4 shrink-0" />
      <span aria-hidden="true">{seconds > 0 ? `${seconds} s` : '0 s'}</span>
      <span className="sr-only">{timeLeftText(seconds)}</span>
    </p>
  )
}

export default HeaderTimer
