// What a signed-in player's finished game sends to their account: the result of the
// account holder — Player 1 (on One Device, the person whose account started the game,
// whatever name they typed) — for every category of the game. Pure: built from the
// session the game already has; the backend derives Kit pieces and statistics. Whether a
// Trivia game was won (the final question answered right) is sent: the per-category
// counts cannot tell it.
//
// Never sent: question texts, individual answers, the other players' names.
import type { QuizSession } from '@/types/quiz'
import { hasWon } from '@/core/trivia/triviaProgress'
import type { TriviaSession } from '@/types/trivia'
import type { FinishedGame } from '@/types/account'

type AnyAnswers = { playerId: string; categoryId: string; isCorrect: boolean }[]

// The holder's answered and correct counts per category, in the game's category order
// (categories with no answers included: a Trivia Kit is only complete if every piece is).
function categoryResults(categoryIds: string[], answers: AnyAnswers, holderId: string) {
  return categoryIds.map((categoryId) => {
    const own = answers.filter((a) => a.playerId === holderId && a.categoryId === categoryId)
    return { categoryId, answered: own.length, correct: own.filter((a) => a.isCorrect).length }
  })
}

const playMode = (players: number) => (players > 1 ? 'one_device' : 'single')

export function finishedTriviaGame(session: TriviaSession, clientGameId: string): FinishedGame {
  const { players, categoryIds, difficulty, partsPerPiece } = session.config
  return {
    clientGameId,
    gameType: 'trivia',
    playMode: playMode(players.length),
    playerCount: players.length,
    difficulty,
    partsPerPiece,
    won: hasWon(session, players[0].id),
    categories: categoryResults(categoryIds, session.answers, players[0].id),
  }
}

export function finishedQuizGame(session: QuizSession, clientGameId: string): FinishedGame {
  const { players, categoryIds, difficulty } = session.config
  return {
    clientGameId,
    gameType: 'quiz',
    playMode: playMode(players.length),
    playerCount: players.length,
    difficulty,
    categories: categoryResults(categoryIds, session.answers, players[0].id),
  }
}
