import { useEffect, useState } from 'react'
import { Hourglass } from 'lucide-react'
import {
  AFTER_READING_TEXT,
  continueAnnouncement,
  continuesInText,
  STAY_LABEL,
  type AutoContinue,
} from '@/components/game/autoContinueText'

const ANNOUNCED_LAST = 5

// One quiet line under the learning state's Next button: when the game goes on by itself,
// and how to stay. Not a second question timer: that one is gone once the answer is in.
function AutoContinueNote({ autoContinue, onStayed }: { autoContinue: AutoContinue; onStayed?: () => void }) {
  const { secondsLeft, waitingForReading = false, onStay } = autoContinue
  const [first] = useState(secondsLeft)
  // The live region starts empty and is filled a moment later: a region that appears with
  // its text is often not announced.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 0)
    return () => clearTimeout(timer)
  }, [])
  const announced =
    ready && !waitingForReading && (secondsLeft === first || secondsLeft === ANNOUNCED_LAST)
      ? continueAnnouncement(secondsLeft, secondsLeft === first)
      : ''

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <p aria-live="polite" className="sr-only">
        {announced}
      </p>
      <p className="flex items-center gap-2 text-base font-semibold text-muted-foreground tabular-nums">
        <Hourglass aria-hidden="true" className="size-5 shrink-0" />
        {waitingForReading ? AFTER_READING_TEXT : continuesInText(secondsLeft)}
      </p>
      {onStay && (
        <button
          type="button"
          onClick={() => {
            onStay()
            onStayed?.()
          }}
          className="inline-flex min-h-11 items-center rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {STAY_LABEL}
        </button>
      )}
    </div>
  )
}

export default AutoContinueNote
