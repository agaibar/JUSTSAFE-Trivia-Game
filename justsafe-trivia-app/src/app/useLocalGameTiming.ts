import { useSyncExternalStore } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import { isLastTurn } from '@/core/quiz/quizEngine'
import { getKitCompletedBy } from '@/core/trivia/triviaEngine'
import { useFeedbackAutoAdvance } from '@/hooks/useFeedbackAutoAdvance'
import { useLocalQuestionTimer } from '@/hooks/useLocalQuestionTimer'
import type { QuizSession } from '@/types/quiz'
import type { TriviaSession } from '@/types/trivia'

type LocalGame<S> = {
  session: S | null
  timeOut: (session: S) => void
  continueFrom: (session: S) => void
}

// The time of the games played on this device (Single Player, One device), for Trivia and
// the Quiz: the time per question, and the automatic continue after an answer. Both share
// the app's pauses (`paused`: a game dialog open, the page hidden). Several devices never
// use them: the room's server keeps the time there (RoomTrivia).
export function useLocalGameTiming({
  trivia,
  quiz,
  paused,
}: {
  trivia: LocalGame<TriviaSession>
  quiz: LocalGame<QuizSession>
  paused: boolean
}) {
  const { settings } = useAccessibility()
  const triviaTimer = useLocalQuestionTimer(trivia.session, paused, trivia.timeOut)
  const quizTimer = useLocalQuestionTimer(quiz.session, paused, quiz.timeOut)
  // After an answer, the game goes on by itself (Accessibility setting, on by default): the
  // same pauses, and it waits while the learning state is read aloud.
  const speaking = useSyncExternalStore(speech.subscribe, speech.getState)
  const readingFeedback = speaking.speaking && speaking.source === 'feedback'
  const triviaAutoContinue = useFeedbackAutoAdvance({
    game: trivia.session,
    enabled: settings.autoContinue,
    // The answer that completes a Kit ends the game: the result is the player's to open.
    isLast: (session) => getKitCompletedBy(session) !== undefined,
    reading: readingFeedback,
    paused,
    onContinue: trivia.continueFrom,
  })
  const quizAutoContinue = useFeedbackAutoAdvance({
    game: quiz.session,
    enabled: settings.autoContinue,
    isLast: isLastTurn,
    reading: readingFeedback,
    paused,
    onContinue: quiz.continueFrom,
  })
  return { triviaTimer, quizTimer, triviaAutoContinue, quizAutoContinue }
}
