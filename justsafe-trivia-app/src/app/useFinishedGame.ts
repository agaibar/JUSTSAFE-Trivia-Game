import { useAccount } from '@/account/accountContext'
import { holderName } from '@/account/accountState'
import { useGameSaving, type FinishedSession } from '@/account/useGameSaving'
import { useGameRecording, useLocalProfile, useProfileOwner } from '@/history/useLocalProfile'
import type { QuizState } from '@/hooks/useQuizSession'
import type { TriviaState } from '@/hooks/useTriviaSession'

// What happens to a finished game, and whose it is:
// - the account (optional) saves finished games of a signed-in player; the game itself
//   never waits for it;
// - every finished game is also kept on this device (the local profile: no account
//   needed), the signed-in account's on this device or the guest's;
// - the device's nickname suggests Player 1's name when nobody is signed in.
export function useFinishedGame({ trivia, quiz }: { trivia: TriviaState; quiz: QuizState }) {
  const account = useAccount()
  const finished: FinishedSession | null =
    trivia.status === 'playing' && trivia.session.phase === 'completed'
      ? { kind: 'trivia', session: trivia.session, content: trivia }
      : quiz.status === 'playing' && quiz.session.phase === 'completed'
        ? { kind: 'quiz', session: quiz.session, content: quiz }
        : null
  const saving = useGameSaving(finished)
  useProfileOwner(account.state.status === 'authenticated' ? account.state.account.email : null)
  const finishedRecord = useGameRecording(finished)
  const { nickname } = useLocalProfile()
  const playerOneName = holderName(account.state) ?? (nickname || undefined)
  return { saving, finishedRecord, playerOneName }
}
