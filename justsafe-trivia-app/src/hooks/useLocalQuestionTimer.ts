// The time per question in Single Player and on One device, for both games (Trivia and
// the Quiz). This device keeps the time: it pauses while the game is paused (D-NAV-04),
// unseen, or reading the question aloud automatically. Multiplayer (several devices)
// follows the server's clock instead and never pauses (RoomTrivia).
import type { SpeechState } from '@/accessibility/speech'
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

// The question is being read aloud automatically (not with Listen): its time waits.
export const readingQuestionAloud = (speech: SpeechState) =>
  speech.speaking && speech.automatic === true && speech.source === 'question'

// The only pauses: the game's own dialogs (Menu "Game paused", Accessibility, How to
// play, Leave; never the account screens), a hidden page (another tab, app switched,
// screen locked) and the automatic reading of the question.
export function localTimerPaused(signals: { gameDialogOpen: boolean; pageHidden: boolean; speech: SpeechState }) {
  return signals.gameDialogOpen || signals.pageHidden || readingQuestionAloud(signals.speech)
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
