import { useCallback, useEffect, useRef, useState } from 'react'
import { useAccount } from '@/account/accountContext'
import { belongsToAccount, newClientGameId, saveWithOneRetry } from '@/account/saveGame'
import { saveFinishedGame } from '@/services/accountApi'
import { finishedQuizGame, finishedTriviaGame } from '@/services/finishedGame'
import type { QuizContent } from '@/hooks/useQuizSession'
import type { FinishedGame } from '@/types/account'
import type { QuizSession } from '@/types/quiz'
import type { TriviaSession } from '@/types/trivia'

// With the content it was played with (the device's own record copies its questions).
export type FinishedSession = (
  | { kind: 'trivia'; session: TriviaSession }
  | { kind: 'quiz'; session: QuizSession }
) & { content: QuizContent }

// Saves each finished game to the account that started it, in the background:
// - the account is noted when the game starts (gameStarted): a guest who signs in on the
//   result screen does not get that game, nor does another account signed in meanwhile;
// - each finished game is sent once (the session object identifies it);
// - guests send nothing; a failure shows a discreet notice (failed), never blocking.
export function useGameSaving(finished: FinishedSession | null) {
  const { state } = useAccount()
  const signedInEmail = state.status === 'authenticated' ? state.account.email : null
  const owner = useRef<string | null>(null)
  const handled = useRef(new WeakSet<object>())
  const [failedGame, setFailedGame] = useState<FinishedGame | null>(null)

  // Called by every "start" and "play again": whose game this is.
  const gameStarted = useCallback(() => {
    owner.current = signedInEmail
  }, [signedInEmail])

  const send = useCallback(async (game: FinishedGame) => {
    const result = await saveWithOneRetry(game, { save: saveFinishedGame })
    if (result === 'failed') setFailedGame(game)
  }, [])

  useEffect(() => {
    if (!finished || handled.current.has(finished.session)) return
    handled.current.add(finished.session)
    if (!belongsToAccount(owner.current, signedInEmail)) return
    const id = newClientGameId()
    void send(
      finished.kind === 'trivia' ? finishedTriviaGame(finished.session, id) : finishedQuizGame(finished.session, id),
    )
  }, [finished, signedInEmail, send])

  return {
    gameStarted,
    saveFailed: failedGame !== null,
    // The player's own retry (same client id: never a duplicate).
    retrySave: () => {
      if (!failedGame) return
      setFailedGame(null)
      void send(failedGame)
    },
    dismissSaveFailure: () => setFailedGame(null),
  }
}
