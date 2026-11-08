// The time per question in Single Player and on One device, for both games (Trivia and
// the Quiz). This device keeps the time: it starts when the question appears (also while
// it is read aloud, as on several devices — PO, 2026-11-08) and pauses only while the game
// is paused (D-NAV-04) or unseen. Multiplayer (several devices) follows the server's
// clock instead and never pauses (RoomTrivia).
import { useQuestionTimer } from '@/hooks/useQuestionTimer'
import type { TimePerQuestion } from '@/types/quiz'

// What the timer reads from a local game (TriviaSession, QuizSession).
export type LocalGame = { phase: string; config: { timePerQuestion?: TimePerQuestion } }

// The question being timed: the game itself while a question is open, if the game has a
// time limit. The game stays the same object until the question is answered or times
// out, so it identifies that question; each new question (or game) is a new object.
export function timedQuestion<G extends LocalGame>(game: G | null): { game: G; seconds: number } | null {
  const seconds = game?.config.timePerQuestion ?? null
  return game?.phase === 'question' && seconds !== null ? { game, seconds } : null
}

// The only pauses: the game's own dialogs (Menu "Game paused", Accessibility, How to
// play, Leave; never the account screens) and a hidden page (another tab, app switched,
// screen locked). Reading aloud never pauses it: every player, on every device, has the
// same time from the moment the question appears.
export function localTimerPaused(signals: { gameDialogOpen: boolean; pageHidden: boolean }) {
  return signals.gameDialogOpen || signals.pageHidden
}

// The time left on the local game's open question (null: no limit, or no question open).
// `onTimeout` receives the game as it was when that question opened; the session hooks
// apply it only if the game is still there (a late call changes nothing).
export function useLocalQuestionTimer<G extends LocalGame>(
  game: G | null,
  paused: boolean,
  onTimeout: (game: G) => void,
) {
  const timed = timedQuestion(game)
  return useQuestionTimer({
    questionKey: timed?.game ?? null,
    seconds: timed?.seconds ?? null,
    paused,
    onTimeout: (key) => onTimeout(key as G),
  })
}
