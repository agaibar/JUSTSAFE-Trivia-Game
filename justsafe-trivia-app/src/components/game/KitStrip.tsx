import { Backpack } from 'lucide-react'
import KitElementCard from '@/components/game/KitElementCard'
import { cn } from '@/lib/utils'
import type { ResilienceElement } from '@/types/resilienceKit'

type KitStripProps = {
  // The whole kit for the session, locked elements included.
  elements: ResilienceElement[]
  unlockedIds: string[]
  newIds?: string[]
  variant?: 'compact' | 'detailed'
  // Hide the built-in heading when the screen heading already names the kit.
  title?: string | null
}

function KitStrip({
  elements,
  unlockedIds,
  newIds = [],
  variant = 'compact',
  title = 'Your Resilience Kit',
}: KitStripProps) {
  const collected = elements.filter((e) => unlockedIds.includes(e.id)).length
  const detailed = variant === 'detailed'

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        {title && (
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Backpack aria-hidden="true" className="size-5 text-primary" />
            {title}
          </h2>
        )}
        <p className="text-base text-muted-foreground">
          {collected} of {elements.length} collected
        </p>
      </div>
      <ul
        aria-label="Resilience Kit elements"
        className={cn('grid gap-3', detailed ? 'grid-cols-1' : 'grid-cols-1 sm:standard-text:grid-cols-3')}
      >
        {elements.map((element) => (
          <li key={element.id}>
            <KitElementCard
              element={element}
              unlocked={unlockedIds.includes(element.id)}
              isNew={newIds.includes(element.id)}
              detailed={detailed}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default KitStrip
