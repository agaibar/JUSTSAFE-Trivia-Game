import CategoryProgressList, { type CategoryProgress } from '@/components/game/CategoryProgressList'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { ResilienceElement } from '@/types/resilienceKit'

type ProgressViewProps = {
  categoryProgress: CategoryProgress[]
  newlyUnlocked: ResilienceElement[]
  isLastQuestion: boolean
  onContinue: () => void
}

function ProgressView({
  categoryProgress,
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

      {newlyUnlocked.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">New in your Resilience Kit</h2>
          <ul className="flex flex-col gap-3">
            {newlyUnlocked.map((element) => (
              <li key={element.id} className="rounded-lg border border-border p-4">
                <p className="font-semibold">{element.name}</p>
                <p className="text-muted-foreground">{element.represents}</p>
                <p className="mt-2">{element.whyItMatters}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={onContinue}>
        {isLastQuestion ? 'See results' : 'Next question'}
      </Button>
    </section>
  )
}

export default ProgressView
