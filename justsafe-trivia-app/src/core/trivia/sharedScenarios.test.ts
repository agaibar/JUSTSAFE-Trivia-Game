// The shared rule scenarios (shared/rule-scenarios, repository root): the TypeScript rules
// must answer every case exactly as the server's Python rules do (backend/play/rules).
import { describe, expect, it } from 'vitest'
import { dieFaces, finalDieFaces, rollDie } from '@/core/trivia/die'
import { createTriviaSession, nextPlayerIndex, triviaTransition } from '@/core/trivia/triviaEngine'
import { isKitComplete, triviaKit } from '@/core/trivia/triviaProgress'
import type { CategoryId, Question } from '@/types/question'
import type { TriviaAction, TriviaConfig, TriviaSession } from '@/types/trivia'

type Case = { name: string; rule: string; input: Record<string, unknown>; expected: unknown }
type ScenarioFile = { format: number; game: string; cases: Case[] }

const files = import.meta.glob<ScenarioFile>('../../../../shared/rule-scenarios/*.json', {
  eager: true,
  import: 'default',
})

type KitInput = {
  categoryIds: CategoryId[]
  partsPerPiece: number
  playerId: string
  answers: { playerId: string; categoryId: CategoryId; isCorrect: boolean }[]
}

// A session holding only what the Kit rules read.
function sessionFor(input: KitInput): TriviaSession {
  return {
    config: { players: [], categoryIds: input.categoryIds, difficulty: 'basic', partsPerPiece: input.partsPerPiece },
    turnIndex: 0,
    playerIndex: 0,
    phase: 'roll',
    answers: input.answers.map((a, i) => ({ ...a, questionId: `q${i}`, selectedOptionId: 'x' })),
  }
}

type GameInput = {
  players: TriviaConfig['players']
  categoryIds: CategoryId[]
  difficulty: TriviaConfig['difficulty']
  partsPerPiece: number
  questions: Question[]
  steps: { action: TriviaAction; randoms: number[] }[]
}

// A game from its start through these actions, each with its scripted random numbers.
function playGame(input: GameInput): TriviaSession {
  const { players, categoryIds, difficulty, partsPerPiece, questions } = input
  let session = createTriviaSession({ players, categoryIds, difficulty, partsPerPiece }, questions)
  for (const step of input.steps) {
    const randoms = [...step.randoms]
    session = triviaTransition(session, step.action, questions, () => randoms.shift() as number)
  }
  return session
}

// Each rule name → the TypeScript implementation.
const RULES: Record<string, (input: never) => unknown> = {
  die_faces: (input: { categoryIds: CategoryId[] }) => dieFaces(input.categoryIds),
  final_die_faces: (input: { categoryIds: CategoryId[] }) => finalDieFaces(input.categoryIds),
  roll_die: (input: { categoryIds: CategoryId[]; random: number }) =>
    rollDie(dieFaces(input.categoryIds), () => input.random),
  next_player: (input: { current: number; playerCount: number; lastAnswerCorrect: boolean }) =>
    nextPlayerIndex(input.current, input.playerCount, input.lastAnswerCorrect),
  kit: (input: KitInput) => {
    const session = sessionFor(input)
    return {
      pieces: triviaKit(session, input.playerId).map(({ categoryId, parts, state }) => ({ categoryId, parts, state })),
      complete: isKitComplete(session, input.playerId),
    }
  },
  game: (input: GameInput) => playGame(input),
}

const trivia = Object.entries(files).filter(([, file]) => file.game === 'trivia')

describe('shared rule scenarios (TypeScript side)', () => {
  it('finds the Trivia scenarios', () => {
    expect(trivia.length).toBeGreaterThan(0)
    for (const [, file] of trivia) expect(file.format).toBe(1)
  })

  for (const [path, file] of trivia) {
    for (const scenario of file.cases) {
      it(`${path.split('/').at(-1)}: ${scenario.name}`, () => {
        const rule = RULES[scenario.rule]
        expect(rule, `unknown rule "${scenario.rule}"`).toBeDefined()
        expect(rule(scenario.input as never)).toEqual(scenario.expected)
      })
    }
  }
})
