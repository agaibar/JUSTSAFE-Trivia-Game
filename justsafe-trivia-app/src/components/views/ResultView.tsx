import { resultSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import CategoryProgressList, { type CategoryProgress } from '@/components/game/CategoryProgressList'
import KitStrip from '@/components/game/KitStrip'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { ResilienceElement } from '@/types/resilienceKit'

const LABEL = 'Round complete'
const TITLE = 'Your Resilience Kit'
const ENCOURAGEMENT = 'Every question is a chance to learn. Play again to start building your kit.'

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
  const collected = kitElements.filter((e) => unlockedIds.includes(e.id))
  const hasUnlocked = collected.length > 0
  // End of the automatic reading cycle: what the player achieved, not the controls.
  useAutoRead(
    'result',
    resultSpeech({
      label: LABEL,
      title: TITLE,
      categories: categoryProgress,
      collectedElements: collected,
      total: kitElements.length,
      encouragement: ENCOURAGEMENT,
    }),
  )

  return (
    <section aria-labelledby="result-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-base font-bold tracking-wider text-muted-foreground uppercase">
          {LABEL}
        </p>
        <h1
          id="result-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none sm:text-3xl"
        >
          {TITLE}
        </h1>
      </div>

      <CategoryProgressList items={categoryProgress} />

      {!hasUnlocked && (
        <p className="text-muted-foreground">{ENCOURAGEMENT}</p>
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
