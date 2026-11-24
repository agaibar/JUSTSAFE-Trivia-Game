// The automatic continue after an answer (Single Player, One device): the learning state
// stays FEEDBACK_AUTO_ADVANCE_SECONDS, then the game goes on by itself, as if Next had been
// pressed. The player can always go on sooner (Next) or stay (Stay on this screen), and
// can switch it off (Accessibility). Several devices never use it: the room's server
// decides there (RoomTrivia).
//
// The same countdown as the time per question (useQuestionTimer): one per learning state,
// paused while it is read aloud (it starts after the reading), while a game dialog is open
// or the page is hidden; disposed at once when the game moves on, so a manual Next and the
// automatic one can never both happen. Before it, a short reading time with nothing
// counting (FEEDBACK_GRACE_SECONDS, 2026-11-20): a second countdown of the same kind, also
// paused by a dialog or a hidden page; it runs while the state is read aloud, so it adds no
// wait to a reading.
import { useState } from 'react'
import type { AutoContinue } from '@/components/game/autoContinueText'
import { FEEDBACK_AUTO_ADVANCE_SECONDS, FEEDBACK_GRACE_SECONDS } from '@/core/feedbackTiming'
import { useQuestionTimer } from '@/hooks/useQuestionTimer'

type FeedbackGame = { phase: string }

// The learning state to continue from automatically: the game itself while it shows an
// answer's learning state — never the last one (the result is the player's to open), not
// after "Stay on this screen", not with the setting off.
export function feedbackToContinue<G extends FeedbackGame>(
  game: G | null,
  { enabled, isLast, stayed }: { enabled: boolean; isLast: (game: G) => boolean; stayed: G | null },
): G | null {
  return enabled && game?.phase === 'feedback' && !isLast(game) && stayed !== game ? game : null
}

export function useFeedbackAutoAdvance<G extends FeedbackGame & object>({
  game,
  enabled,
  isLast,
  reading,
  paused,
  onContinue,
}: {
  game: G | null
  // The player's setting (Accessibility: Continue automatically after answers).
  enabled: boolean
  isLast: (game: G) => boolean
  // The learning state is being read aloud (automatically or with Listen).
  reading: boolean
  // A game dialog is open, or the page is hidden.
  paused: boolean
  // Receives the game as it was when the countdown started: the session hooks apply it
  // only if the game is still there.
  onContinue: (game: G) => void
}): AutoContinue | undefined {
  const [stayed, setStayed] = useState<G | null>(null)
  // The learning state whose reading time is over.
  const [graceOver, setGraceOver] = useState<object | null>(null)
  const key = feedbackToContinue(game, { enabled, isLast, stayed })
  const inGrace = key !== null && graceOver !== key
  useQuestionTimer({
    questionKey: inGrace ? key : null,
    seconds: inGrace ? FEEDBACK_GRACE_SECONDS : null,
    paused,
    onTimeout: (from) => setGraceOver(from),
  })
  const { secondsLeft } = useQuestionTimer({
    questionKey: key,
    seconds: key ? FEEDBACK_AUTO_ADVANCE_SECONDS : null,
    paused: paused || reading || inGrace,
    onTimeout: (from) => onContinue(from as G),
  })
  if (!key || secondsLeft === null) return undefined
  return { secondsLeft, inGrace, waitingForReading: reading, onStay: () => setStayed(key) }
}
