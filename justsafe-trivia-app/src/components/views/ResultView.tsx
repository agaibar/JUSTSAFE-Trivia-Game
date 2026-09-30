import CategoryProgressList, { type CategoryProgress } from '@/components/game/CategoryProgressList'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { ResilienceElement } from '@/types/resilienceKit'

type ResultViewProps = {
  categoryProgress: CategoryProgress[]
  unlockedElements: ResilienceElement[]
  onPlayAgain: () => void
  onExit: () => void
}

function ResultView({ categoryProgress, unlockedElements, onPlayAgain, onExit }: ResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="result-title" className="flex flex-col gap-6">
      <h1
        id="result-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none sm:text-3xl"
      >
        Session complete
      </h1>

      <CategoryProgressList items={categoryProgress} />

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your Resilience Kit</h2>
        {unlockedElements.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {unlockedElements.map((element) => (
              <li key={element.id} className="rounded-lg border border-border p-4">
                <p className="font-semibold">{element.name}</p>
                <p className="text-muted-foreground">{element.contribution}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            No elements unlocked yet. Every question is a chance to learn: try again to start
            building your kit.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button size="lg" className="h-11 px-6 text-base" onClick={onPlayAgain}>
          Play again
        </Button>
        <Button variant="outline" size="lg" className="h-11 px-6 text-base" onClick={onExit}>
          Back to start
        </Button>
      </div>
    </section>
  )
}

export default ResultView
