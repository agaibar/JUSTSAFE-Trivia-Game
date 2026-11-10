import { describe, expect, it } from 'vitest'
import { documentTitle, screenTitle } from '@/app/pageTitle'
import { createQuizSession } from '@/core/quiz/quizEngine'
import { seededRandom } from '@/core/random'
import { makeQuestion } from '@/core/testFixtures'
import { createTriviaSession } from '@/core/trivia/triviaEngine'
import type { QuizState } from '@/hooks/useQuizSession'
import type { CategoryId } from '@/types/question'
import { DEFAULT_PARTS_PER_PIECE } from '@/types/trivia'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const bank = ALL.flatMap((c) => [1, 2, 3, 4, 5].map((i) => makeQuestion(`${c}-${i}`, c)))
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))

const base = {
  entry: false,
  triviaSession: null,
  roomFlow: null,
  quiz: { status: 'idle' } as QuizState,
  homeScreen: 'home' as const,
  setupVariant: 'single' as const,
}

function quizPlaying(playerCount: number): QuizState {
  const config = { players: players(playerCount), questionsPerPlayer: 5 as const, categoryIds: ALL, difficulty: 'basic' as const }
  return { status: 'playing', session: createQuizSession(config, bank, seededRandom(1)), bank, categories: [] }
}

describe('tab title', () => {
  it('names the screen, then the app', () => {
    expect(documentTitle('Welcome')).toBe('Welcome – JUSTSAFE Trivia')
    expect(documentTitle(null)).toBe('JUSTSAFE Trivia')
  })

  it('Home has no screen title; the Welcome screen and Multiplayer have theirs', () => {
    expect(screenTitle(base)).toBeNull()
    expect(screenTitle({ ...base, entry: true })).toBe('Welcome')
    expect(screenTitle({ ...base, homeScreen: 'multiplayer' })).toBe('Multiplayer')
  })

  it('a set-up is named after its variant', () => {
    const setup: QuizState = { status: 'setup', bank, categories: [] }
    expect(screenTitle({ ...base, quiz: setup })).toBe('Single Player')
    expect(screenTitle({ ...base, quiz: setup, setupVariant: 'one-device' })).toBe('One device')
    expect(screenTitle({ ...base, quiz: setup, setupVariant: 'multi-device' })).toBe('Create a room')
  })

  it('rooms: joining, or the room code', () => {
    expect(screenTitle({ ...base, roomFlow: { screen: 'join', code: null } })).toBe('Join a room')
    const ticket = { code: 'ABCD', token: 't', participantId: 1 }
    expect(screenTitle({ ...base, roomFlow: { screen: 'room', ticket, initial: null } })).toBe('Room ABCD')
  })

  it('the Quiz: the question position, with the active player on One device', () => {
    expect(screenTitle({ ...base, quiz: quizPlaying(1) })).toBe('Question 1 of 5')
    expect(screenTitle({ ...base, quiz: quizPlaying(2) })).toBe('Player 1 · Question 1 of 5')
  })

  it('Trivia comes first and names its phase', () => {
    const config = { players: players(2), categoryIds: ALL, difficulty: 'basic' as const, partsPerPiece: DEFAULT_PARTS_PER_PIECE }
    const triviaSession = createTriviaSession(config, bank)
    expect(screenTitle({ ...base, entry: false, triviaSession, quiz: quizPlaying(1) })).toBe('Player 1 · Roll the die')
  })
})
