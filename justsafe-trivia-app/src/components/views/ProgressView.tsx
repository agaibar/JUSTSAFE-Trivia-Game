import CategoryProgressList, { type CategoryProgress } from '@/components/game/CategoryProgressList'
import KitStrip from '@/components/game/KitStrip'
import UnlockCallout from '@/components/game/UnlockCallout'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { ResilienceElement } from '@/types/resilienceKit'

type ProgressViewProps = {
  categoryProgress: CategoryProgress[]
  kitElements: ResilienceElement[]
  unlockedIds: string[]
  newlyUnlocked: ResilienceElement[]
  isLastQuestion: boolean
  onContinue: () => void
}

function ProgressView({
  categoryProgress,
  kitElements,
  unlockedIds,
  newlyUnlocked,
  isLastQuestion,
  onContinue,
}: ProgressViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-6">
      <h1
        id="progress-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none sm:text-3xl"
      >
        Your Resilience Progress
      </h1>

      <CategoryProgressList items={categoryProgress} />

      {newlyUnlocked.length > 0 ? (
        <UnlockCallout elements={newlyUnlocked} />
      ) : (
        <p className="text-muted-foreground">
          Every answer adds to what you know. Keep learning to grow your kit.
        </p>
      )}

      <KitStrip
        elements={kitElements}
        unlockedIds={unlockedIds}
        newIds={newlyUnlocked.map((e) => e.id)}
      />

      <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={onContinue}>
        {isLastQuestion ? 'See results' : 'Next question'}
      </Button>
    </section>
  )
}

export default ProgressView
