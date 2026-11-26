import { kitPieces, playerScore } from '@/core/quiz/quizProgress'
import type { Category, Question } from '@/types/question'
import type { QuizSession } from '@/types/quiz'

// Every player's result for the Quiz's result screen.
export function quizResultPlayers(session: QuizSession, bank: Question[], categories: Category[]) {
  return session.config.players.map((player) => ({
    ...player,
    score: playerScore(session, player.id),
    pieces: kitPieces(
      session,
      bank,
      player.id,
      categories.map((c) => c.id),
    ),
  }))
}
