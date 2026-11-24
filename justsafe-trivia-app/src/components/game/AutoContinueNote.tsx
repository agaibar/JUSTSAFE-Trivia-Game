import { useEffect, useState, type CSSProperties } from 'react'
import { BookOpen, Hourglass } from 'lucide-react'
import {
  AFTER_READING_TEXT,
  continueAnnouncement,
  continuesInText,
  GRACE_DETAIL,
  GRACE_TITLE,
  STAY_LABEL,
  type AutoContinue,
} from '@/components/game/autoContinueText'
import { FEEDBACK_GRACE_SECONDS } from '@/core/feedbackTiming'

const ANNOUNCED_LAST = 5

// Beside the learning state's Next button: when the game goes on by itself, and how to
// stay. Not a second question timer: that one is gone once the answer is in.
// A pill that reads as part of the action (2026-11-20), never a quiet grey line below it:
// first the reading time (no number, so it never looks like a stopped timer, with a thin
// bar filling over those seconds), then the seconds left. Stay beside it, or under it when
// the row has no room (never under Next).
function AutoContinueNote({ autoContinue, onStayed }: { autoContinue: AutoContinue; onStayed?: () => void }) {
  const { secondsLeft, inGrace = false, waitingForReading = false, onStay } = autoContinue
  const counting = !inGrace && !waitingForReading
  const [first] = useState(secondsLeft)
  // The live region starts empty and is filled a moment later: a region that appears with
  // its text is often not announced.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 0)
    return () => clearTimeout(timer)
  }, [])
  // Heard when the countdown starts and at 5 seconds, never every second; nothing during
  // the reading time (the verdict, focused, is being read).
  const announced =
    ready && counting && (secondsLeft === first || secondsLeft === ANNOUNCED_LAST)
      ? continueAnnouncement(secondsLeft, secondsLeft === first)
      : ''

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
      <p aria-live="polite" className="sr-only">
        {announced}
      </p>
      <p
        data-auto-continue={counting ? 'counting' : inGrace && !waitingForReading ? 'grace' : 'reading'}
        className="relative flex min-h-11 max-w-full items-center gap-2 overflow-hidden rounded-2xl border-2 border-border bg-muted px-2.5 py-1 text-base leading-tight font-semibold text-foreground tabular-nums"
      >
        {counting ? (
          <Hourglass aria-hidden="true" className="size-5 shrink-0 text-primary" />
        ) : (
          <BookOpen aria-hidden="true" className="size-5 shrink-0 text-primary" />
        )}
        {waitingForReading ? (
          <span className="min-w-0">{AFTER_READING_TEXT}</span>
        ) : inGrace ? (
          <span className="flex flex-col whitespace-nowrap">
            <span>{GRACE_TITLE}</span>
            <span className="text-sm font-medium text-muted-foreground">{GRACE_DETAIL}</span>
          </span>
        ) : (
          <span className="whitespace-nowrap">{continuesInText(secondsLeft)}</span>
        )}
        {/* The reading time passing (decorative; still with reduced motion). */}
        {inGrace && !waitingForReading && (
          <span
            aria-hidden="true"
            className="auto-continue-grace"
            style={{ '--grace': `${FEEDBACK_GRACE_SECONDS}s` } as CSSProperties}
          />
        )}
      </p>
      {onStay && (
        <button
          type="button"
          onClick={() => {
            onStay()
            onStayed?.()
          }}
          className="inline-flex min-h-8 items-center rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {STAY_LABEL}
        </button>
      )}
    </div>
  )
}

export default AutoContinueNote
