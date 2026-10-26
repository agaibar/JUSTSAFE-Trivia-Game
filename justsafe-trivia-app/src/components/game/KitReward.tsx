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
        'flex items-start gap-3 rounded-xl border-2 border-reward-border bg-reward-surface p-4',
        complete && 'border-l-8',
        animate && 'kit-reward-appear',
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-reward-foreground" />
      <div className="flex flex-col gap-1">
        <p className="text-lg font-bold text-reward-foreground">{title}</p>
        <p>{detail}</p>
      </div>
    </div>
  )
}

export default KitReward
