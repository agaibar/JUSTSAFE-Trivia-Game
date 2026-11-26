import { CircleCheckBig, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

export type KitRewardContent = {
  title: string
  detail: string
  // The answer completed the category's Kit piece (stronger treatment).
  complete: boolean
  // Appears with a short slide (Trivia); off by default (Quiz).
  animate?: boolean
}

// The small reward after a correct answer, below the learning content: progress on
// the category's Kit piece, or the piece completed. Short on purpose; the full Kit is
// shown on the result screen.
function KitReward({ title, detail, complete, animate = false }: KitRewardContent) {
  const Icon = complete ? CircleCheckBig : Sparkles
  return (
    <div
      className={cn(
        // In the learning state's two columns (its container from 48rem): less padding above
        // and below (2026-11-20).
        'flex items-start gap-3 rounded-xl border-2 border-reward-border bg-reward-surface p-4 @3xl:px-3 @3xl:py-2.5',
        // Phones (mobile review, 2026-11-24): the reward in one line — the Kit above shows the
        // piece itself — its detail for screen readers.
        'max-sm:items-center max-sm:gap-2 max-sm:px-3 max-sm:py-2',
        complete && 'border-l-8',
        animate && 'kit-reward-appear',
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-reward-foreground max-sm:mt-0 max-sm:size-5" />
      {/* In the two columns, the title and its detail run on as one paragraph (the title
          still first and bold), so the reward takes a line less (2026-11-20). */}
      <div className="flex flex-col gap-1 @3xl:block">
        <p className="text-lg font-bold text-reward-foreground max-sm:text-base max-sm:leading-snug @3xl:inline">{title}</p>
        <span className="sr-only @3xl:not-sr-only"> </span>
        <p className="max-sm:sr-only @3xl:inline">{detail}</p>
      </div>
    </div>
  )
}

export default KitReward
