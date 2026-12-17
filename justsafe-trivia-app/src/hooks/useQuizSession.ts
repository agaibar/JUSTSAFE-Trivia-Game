// Orchestrator between content, the Quiz rules and the interface. Holds React state
// only: every rule is delegated to src/core/quiz/.
import { useCallback, useRef, useState } from 'react'
import { createQuizSession, quizTransition } from '@/core/quiz/quizEngine'
import type { Random } from '@/core/random'
import { getCategories, loadQuestionBank } from '@/services/contentService'
import type { Category, Question } from '@/types/question'
import type { QuizAction, QuizConfig, QuizSession } from '@/types/quiz'

// Everything the Quiz reads. Its Resilience Kit (one piece per category) is derived
// from the answers, so it needs no content of its own.
export type QuizContent = { bank: Question[]; categories: Category[] }

export type QuizState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | ({ status: 'setup' } & QuizContent)
  | ({ status: 'playing'; session: QuizSession } & QuizContent)

const contentOf = ({ bank, categories }: QuizContent): QuizContent => ({ bank, categories })

export function useQuizSession(random: Random = Math.random) {
  const [state, setState] = useState<QuizState>({ status: 'idle' })
  // Kept so "back to set-up" shows the game that was just played.
  const [lastConfig, setLastConfig] = useState<QuizConfig>()
  // Ignores a load that was superseded by exit().
  const requestId = useRef(0)

  const openSetup = useCallback(async () => {
    const id = ++requestId.current
    setState({ status: 'loading' })
    try {
      const [bank, categories] = await Promise.all([loadQuestionBank(), getCategories()])
      if (id === requestId.current) setState({ status: 'setup', bank, categories })
    } catch (error) {
      if (id === requestId.current) {
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not load the questions.',
        })
      }
    }
  }, [])

  const start = useCallback(
    (config: QuizConfig) => {
      setLastConfig(config)
      setState((prev) => {
        // From the set-up, or "Play again" from the end of a game.
        if (prev.status !== 'setup' && prev.status !== 'playing') return prev
        try {
          const session = createQuizSession(config, prev.bank, random)
          return { status: 'playing', session, ...contentOf(prev) }
        } catch (error) {
          return { status: 'error', message: error instanceof Error ? error.message : 'Could not start the Quiz.' }
        }
      })
    },
    [random],
  )

  const dispatch = useCallback((action: QuizAction) => {
    setState((prev) =>
      prev.status === 'playing'
        ? { ...prev, session: quizTransition(prev.session, action, prev.bank) }
        : prev,
    )
  }, [])

  // The time ran out on the question open in `session`. A late call, after the game has moved
  // on (answered, next question, another game), changes nothing.
  // The option selected but not confirmed on the question open in `session`
  // (interface state, kept here only so the time running out can confirm it).
  const selection = useRef<{ session: QuizSession; optionId: string } | null>(null)
  const select = useCallback((session: QuizSession, optionId: string) => {
    selection.current = { session, optionId }
  }, [])

  // An option selected then is confirmed as the answer (2026-12-15, replacing D9).
  const timeOut = useCallback((session: QuizSession) => {
    const selectedOptionId = selection.current?.session === session ? selection.current.optionId : null
    setState((prev) =>
      prev.status === 'playing' && prev.session === session
        ? { ...prev, session: quizTransition(prev.session, { type: 'TIMEOUT', selectedOptionId }, prev.bank) }
        : prev,
    )
  }, [])

  // The automatic continue of the learning state shown in `session` (as Next). A late call,
  // after the player has already gone on, changes nothing.
  const continueFrom = useCallback((session: QuizSession) => {
    setState((prev) =>
      prev.status === 'playing' && prev.session === session
        ? { ...prev, session: quizTransition(prev.session, { type: 'CONTINUE' }, prev.bank) }
        : prev,
    )
  }, [])

  const backToSetup = useCallback(() => {
    setState((prev) =>
      prev.status === 'playing' ? { status: 'setup', ...contentOf(prev) } : prev,
    )
  }, [])

  const exit = useCallback(() => {
    requestId.current++
    setState({ status: 'idle' })
  }, [])

  return { state, lastConfig, random, openSetup, start, dispatch, select, timeOut, continueFrom, backToSetup, exit }
}
