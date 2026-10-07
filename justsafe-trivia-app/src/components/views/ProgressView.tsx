import { progressSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import CategoryProgressList, { type CategoryProgress } from '@/components/game/CategoryProgressList'
import KitStrip from '@/components/game/KitStrip'
import UnlockCallout from '@/components/game/UnlockCallout'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { ResilienceElement } from '@/types/resilienceKit'

const TITLE = 'Your Resilience Progress'
const ENCOURAGEMENT = 'Every answer adds to what you know. Keep learning to grow your kit.'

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
  // Automatic reading continues with what the answer changed: progress and the kit.
  useAutoRead(
    'progress',
    progressSpeech({
      title: TITLE,
      categories: categoryProgress,
      newlyUnlocked,
      encouragement: ENCOURAGEMENT,
      collected: kitElements.filter((e) => unlockedIds.includes(e.id)).length,
      total: kitElements.length,
    }),
  )

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-6">
      <h1
        id="progress-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none sm:text-3xl"
      >
        {TITLE}
      </h1>

      <CategoryProgressList items={categoryProgress} />

      {newlyUnlocked.length > 0 ? (
        <UnlockCallout elements={newlyUnlocked} />
      ) : (
        <p className="text-muted-foreground">{ENCOURAGEMENT}</p>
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
