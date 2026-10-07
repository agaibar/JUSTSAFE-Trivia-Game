import { Sparkles } from 'lucide-react'
import type { ResilienceElement } from '@/types/resilienceKit'

type UnlockCalloutProps = {
  elements: ResilienceElement[]
}

// Reward moment, shown only when the last answer actually unlocked something.
function UnlockCallout({ elements }: UnlockCalloutProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border-2 border-l-8 border-reward-border bg-reward-surface p-4">
      <Sparkles aria-hidden="true" className="mt-0.5 size-8 shrink-0 text-reward-foreground" />
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-reward-foreground">Unlocked for your kit</h2>
        <ul className="flex flex-col gap-3">
          {elements.map((element) => (
            <li key={element.id} className="flex flex-col gap-1">
              <p className="text-xl font-bold">{element.name}</p>
              <p>{element.whyItMatters}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default UnlockCallout
