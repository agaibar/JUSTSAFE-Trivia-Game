import CategoryProgressList, { type CategoryProgress } from '@/components/game/CategoryProgressList'
import KitStrip from '@/components/game/KitStrip'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { ResilienceElement } from '@/types/resilienceKit'

type ResultViewProps = {
  categoryProgress: CategoryProgress[]
  kitElements: ResilienceElement[]
  unlockedIds: string[]
  onPlayAgain: () => void
  onExit: () => void
}

function ResultView({
  categoryProgress,
  kitElements,
  unlockedIds,
  onPlayAgain,
  onExit,
}: ResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const hasUnlocked = kitElements.some((e) => unlockedIds.includes(e.id))

  return (
    <section aria-labelledby="result-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-base font-bold tracking-wider text-muted-foreground uppercase">
          Round complete
        </p>
        <h1
          id="result-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none sm:text-3xl"
        >
          Your Resilience Kit
        </h1>
      </div>

      <CategoryProgressList items={categoryProgress} />

      {!hasUnlocked && (
        <p className="text-muted-foreground">
          Every question is a chance to learn. Play again to start building your kit.
        </p>
      )}

      <KitStrip elements={kitElements} unlockedIds={unlockedIds} variant="detailed" title={null} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="touch" onClick={onPlayAgain}>
          Play again
        </Button>
        <Button variant="outline" size="touch" onClick={onExit}>
          Back to start
        </Button>
      </div>
    </section>
  )
}

export default ResultView
