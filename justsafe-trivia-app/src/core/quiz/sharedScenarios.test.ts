// The shared Quiz scenarios (shared/rule-scenarios, repository root): the TypeScript Quiz
// rules must answer every case exactly as the server's Python rules do
// (backend/play/rules/quiz_game.py, Multiplayer by turns).
import { describe, expect, it } from 'vitest'
import { createQuizSession, getCurrentTurn, isLastTurn, quizTransition } from '@/core/quiz/quizEngine'
import { planQuizQuestions } from '@/core/quiz/questionPlan'
import { shuffle, turnOrder } from '@/core/random'
import type { Question } from '@/types/question'
import type { QuizAction, QuizConfig, QuizSession } from '@/types/quiz'

type Case = { name: string; rule: string; input: Record<string, unknown>; expected: unknown }
type ScenarioFile = { format: number; game: string; cases: Case[] }

const files = import.meta.glob<ScenarioFile>('../../../../shared/rule-scenarios/*.json', {
  eager: true,
  import: 'default',
})

const scripted = (randoms: number[]) => {
  const numbers = [...randoms]
  return () => numbers.shift() as number
}

type TurnInput = { config: QuizConfig; questionIdsByPlayer: Record<string, string[]>; turnIndex: number }
type GameInput = { config: QuizConfig; questions: Question[]; randoms: number[]; actions: QuizAction[] }

const RULES: Record<string, (input: never) => unknown> = {
  shuffle: (input: { items: string[]; randoms: number[] }) => shuffle(input.items, scripted(input.randoms)),
  plan_questions: (input: { config: QuizConfig; questions: Question[]; randoms: number[] }) =>
    planQuizQuestions(input.questions, input.config, scripted(input.randoms)),
  current_turn: (input: TurnInput) => {
    const session: QuizSession = { ...input, phase: 'question', answers: [] }
    const turn = getCurrentTurn(session)
    return {
      playerId: turn.player.id,
      questionNumber: turn.questionNumber,
      questionId: turn.questionId,
      lastTurn: isLastTurn(session),
      turnOrder: turnOrder(input.config.players, input.config.firstPlayerIndex).map((p) => p.id),
    }
  },
  game: (input: GameInput) => {
    let session = createQuizSession(input.config, input.questions, scripted(input.randoms))
    for (const action of input.actions) session = quizTransition(session, action, input.questions)
    return session
  },
}

const quiz = Object.entries(files).filter(([, file]) => file.game === 'quiz')

describe('shared Quiz rule scenarios (TypeScript side)', () => {
  it('finds the Quiz scenarios', () => {
    expect(quiz.length).toBeGreaterThan(0)
    for (const [, file] of quiz) expect(file.format).toBe(1)
  })

  for (const [path, file] of quiz) {
    for (const scenario of file.cases) {
      it(`${path.split('/').at(-1)}: ${scenario.name}`, () => {
        const rule = RULES[scenario.rule]
        expect(rule, `unknown rule "${scenario.rule}"`).toBeDefined()
        expect(rule(scenario.input as never)).toEqual(scenario.expected)
      })
    }
  }
})
