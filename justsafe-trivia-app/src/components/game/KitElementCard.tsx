import { Award, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ResilienceElement } from '@/types/resilienceKit'
import { LOCKED_LABEL, UNLOCKED_LABEL } from '@/components/game/gameText'

type KitElementCardProps = {
  element: ResilienceElement
  unlocked: boolean
}

// One Resilience Kit element. State is always spelled out ("Locked" / "Unlocked"):
// amber and the icon only reinforce it. Unlock thresholds are never shown.
// An unlocked element also says what it gives you.
function KitElementCard({ element, unlocked }: KitElementCardProps) {
  const Icon = unlocked ? Award : Lock

  return (
    <div
      className={cn(
        'flex h-full items-center gap-3 rounded-xl border-2 p-3',
        unlocked
          ? 'border-reward-border bg-reward-surface'
          : 'border-dashed border-input bg-muted text-muted-foreground',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-12 shrink-0 place-items-center rounded-lg border-2',
          unlocked
            ? 'border-reward-border bg-reward text-foreground'
            : 'border-dashed border-input bg-card',
        )}
      >
        <Icon className="size-6" />
      </span>

      <span className="flex flex-col gap-1">
        <span className={cn('leading-snug font-semibold', unlocked && 'text-foreground')}>
          {element.name}
        </span>
        <span className="flex flex-wrap gap-1.5">
          <StatePill unlocked={unlocked} />
        </span>
        {unlocked && <span className="text-base">{element.contribution}</span>}
      </span>
    </div>
  )
}

function StatePill({ unlocked }: { unlocked: boolean }) {
  return (
    <span
      className={cn(
        'rounded-full border px-2 text-sm font-bold',
        unlocked
          ? 'border-reward-border bg-card text-reward-foreground'
          : 'border-input bg-card text-muted-foreground',
      )}
    >
      {unlocked ? UNLOCKED_LABEL : LOCKED_LABEL}
    </span>
  )
}

export default KitElementCard
