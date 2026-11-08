// Orchestrator between content, the Trivia rules and the interface. Holds React state
// only: every rule is delegated to src/core/trivia/. The content comes from the set-up
// (already loaded by useQuizSession), so this hook does not load anything.
import { useCallback, useState } from 'react'
import type { Random } from '@/core/random'
import { createTriviaSession, triviaTransition } from '@/core/trivia/triviaEngine'
import type { QuizContent } from '@/hooks/useQuizSession'
import type { TriviaAction, TriviaConfig, TriviaSession } from '@/types/trivia'

export type TriviaState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | ({ status: 'playing'; session: TriviaSession } & QuizContent)

export function useTriviaSession(random: Random = Math.random) {
  const [state, setState] = useState<TriviaState>({ status: 'idle' })

  const start = useCallback((config: TriviaConfig, { bank, categories }: QuizContent) => {
    try {
      setState({ status: 'playing', session: createTriviaSession(config, bank), bank, categories })
    } catch (error) {
      setState({ status: 'error', message: error instanceof Error ? error.message : 'Could not start Trivia.' })
    }
  }, [])

  // The random source is used inside the transition (die roll, question draw).
  const dispatch = useCallback(
    (action: TriviaAction) => {
      setState((prev) =>
        prev.status === 'playing'
          ? { ...prev, session: triviaTransition(prev.session, action, prev.bank, random) }
          : prev,
      )
    },
    [random],
  )

  // The time ran out on the question open in `session`. A late call, after the game has moved
  // on (answered, next question, another game), changes nothing.
  const timeOut = useCallback(
    (session: TriviaSession) => {
      setState((prev) =>
        prev.status === 'playing' && prev.session === session
          ? { ...prev, session: triviaTransition(prev.session, { type: 'TIMEOUT' }, prev.bank, random) }
          : prev,
      )
    },
    [random],
  )

  // The automatic continue of the learning state shown in `session` (as Next). A late call,
  // after the player has already gone on, changes nothing.
  const continueFrom = useCallback(
    (session: TriviaSession) => {
      setState((prev) =>
        prev.status === 'playing' && prev.session === session
          ? { ...prev, session: triviaTransition(prev.session, { type: 'CONTINUE' }, prev.bank, random) }
          : prev,
      )
    },
    [random],
  )

  const exit = useCallback(() => setState({ status: 'idle' }), [])

  return { state, start, dispatch, timeOut, continueFrom, exit }
}
