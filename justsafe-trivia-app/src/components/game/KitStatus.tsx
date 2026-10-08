import { Sparkles } from 'lucide-react'
import type { ResilienceElement } from '@/types/resilienceKit'

type KitStatusProps = {
  newlyUnlocked: ResilienceElement[]
  collected: number
  total: number
}

// Compact Resilience Kit update inside the learning state: the kit status, and the new
// element only when this answer unlocked one. Not a reward event: the future
// Trivia / Challenge reward overlay (D-REWARD-01) is a separate, explicit step.
function KitStatus({ newlyUnlocked, collected, total }: KitStatusProps) {
  return (
    <div className="flex flex-col gap-3">
      {newlyUnlocked.map((element) => (
        <div
          key={element.id}
          className="flex items-start gap-3 rounded-xl border-2 border-l-8 border-reward-border bg-reward-surface p-4"
        >
          <Sparkles aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-reward-foreground" />
          <div className="flex flex-col gap-1">
            <p className="text-lg font-bold">
              <span className="text-reward-foreground">New for your kit:</span> {element.name}
            </p>
            <p>{element.whyItMatters}</p>
          </div>
        </div>
      ))}
      <p className="font-semibold text-muted-foreground">
        Your Resilience Kit · {collected} of {total} collected
      </p>
    </div>
  )
}

export default KitStatus
