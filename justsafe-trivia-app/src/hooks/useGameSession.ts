// Orchestrator between content, engine and interface. Holds React state only:
// every game rule is delegated to src/core/.
import { useCallback, useRef, useState } from 'react'
import { createSession, selectSessionQuestions, transition } from '@/core/gameEngine'
import { getCategories, loadSessionContent } from '@/services/contentService'
import type { GameAction, GameSession, SessionConfig, SessionContent } from '@/types/game'
import type { Category } from '@/types/question'

export type GameState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'playing'
      session: GameSession
      content: SessionContent
      categories: Category[]
    }

export function useGameSession() {
  const [state, setState] = useState<GameState>({ status: 'idle' })
  // Ignores results of a start() that was superseded by a newer start() or exit().
  const requestId = useRef(0)

  const start = useCallback(async (config: SessionConfig) => {
    const id = ++requestId.current
    setState({ status: 'loading' })
    try {
      const [content, allCategories] = await Promise.all([
        loadSessionContent(config.categoryIds),
        getCategories(),
      ])
      const session = createSession(config, selectSessionQuestions(content.questions, config))
      const categories = allCategories.filter((c) => config.categoryIds.includes(c.id))
      if (id === requestId.current) setState({ status: 'playing', session, content, categories })
    } catch (error) {
      if (id === requestId.current) {
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not start the game.',
        })
      }
    }
  }, [])

  const dispatch = useCallback((action: GameAction) => {
    setState((prev) =>
      prev.status === 'playing'
        ? { ...prev, session: transition(prev.session, action, prev.content) }
        : prev,
    )
  }, [])

  const exit = useCallback(() => {
    requestId.current++
    setState({ status: 'idle' })
  }, [])

  return { state, start, dispatch, exit }
}
