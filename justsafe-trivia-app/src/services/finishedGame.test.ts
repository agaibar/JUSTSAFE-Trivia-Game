import { describe, expect, it } from 'vitest'
import { finishedQuizGame, finishedTriviaGame } from '@/services/finishedGame'
import type { CategoryId } from '@/types/question'
import type { QuizSession } from '@/types/quiz'
import type { TriviaSession } from '@/types/trivia'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const answer = (playerId: string, categoryId: CategoryId, isCorrect: boolean) => ({
  playerId,
  categoryId,
  questionId: `${categoryId}-q`,
  selectedOptionId: 'opt-a',
  isCorrect,
})

const players = [
  { id: 'p1', name: 'María' },
  { id: 'p2', name: 'Juan' },
  { id: 'p3', name: 'Lucía' },
]

describe('the finished game sent to the account', () => {
  it('Trivia One Device: Player 1’s results for every category, even when another player won', () => {
    const session: TriviaSession = {
      config: { players, categoryIds: ALL, difficulty: 'basic', partsPerPiece: 2 },
      turnIndex: 12,
      playerIndex: 1,
      phase: 'completed',
      answers: [
        answer('p1', 'climate-science', true),
        answer('p1', 'climate-science', true),
        answer('p1', 'extreme-weather', false),
        // Juan completed his Kit first.
        ...ALL.flatMap((c) => [answer('p2', c, true), answer('p2', c, true)]),
      ],
    }
    const game = finishedTriviaGame(session, 'id-1')
    expect(game).toEqual({
      clientGameId: 'id-1',
      gameType: 'trivia',
      playMode: 'one_device',
      playerCount: 3,
      difficulty: 'basic',
      partsPerPiece: 2,
      won: false,
      categories: [
        { categoryId: 'climate-science', answered: 2, correct: 2 },
        { categoryId: 'extreme-weather', answered: 1, correct: 0 },
        { categoryId: 'climate-justice', answered: 0, correct: 0 },
        { categoryId: 'disinformation', answered: 0, correct: 0 },
      ],
    })
    // Player 1 did not answer a final question right: not won.
    expect(game.categories.every((c) => c.correct >= 2)).toBe(false)
  })

  it('never sends the players’ names, question ids or answers', () => {
    const session: TriviaSession = {
      config: { players: players.slice(0, 1), categoryIds: ALL, difficulty: 'challenge', partsPerPiece: 2 },
      turnIndex: 8,
      playerIndex: 0,
      phase: 'completed',
      answers: ALL.flatMap((c) => [answer('p1', c, true), answer('p1', c, true)]),
    }
    const sent = JSON.stringify(finishedTriviaGame(session, 'id-2'))
    for (const hidden of ['María', 'questionId', 'selectedOptionId', '-q']) expect(sent).not.toContain(hidden)
    expect(finishedTriviaGame(session, 'id-2').playMode).toBe('single')
  })

  it('Quiz: the selected categories, no parts per piece', () => {
    const session: QuizSession = {
      config: {
        players: players.slice(0, 2),
        questionsPerPlayer: 5,
        categoryIds: ['climate-science', 'disinformation'],
        difficulty: 'both',
      },
      questionIdsByPlayer: {},
      turnIndex: 10,
      phase: 'completed',
      answers: [
        answer('p1', 'climate-science', true),
        answer('p2', 'climate-science', false),
        answer('p1', 'disinformation', false),
        answer('p1', 'disinformation', true),
      ],
    }
    expect(finishedQuizGame(session, 'id-3')).toEqual({
      clientGameId: 'id-3',
      gameType: 'quiz',
      playMode: 'one_device',
      playerCount: 2,
      difficulty: 'both',
      categories: [
        { categoryId: 'climate-science', answered: 1, correct: 1 },
        { categoryId: 'disinformation', answered: 2, correct: 1 },
      ],
    })
  })
})
