// Trivia Resilience Kit, derived from the answers (never stored). It keeps its own
// mathematics, separate from the Quiz: each correct answer in a category adds one part
// to that category's piece, up to `partsPerPiece`; the game's objective is the whole
// Kit. Wrong answers never remove parts.
import type { PieceState } from '@/core/quiz/quizProgress'
import type { CategoryId } from '@/types/question'
import type { TriviaSession } from '@/types/trivia'

// 0 parts: locked · some parts: in progress · all parts: complete (the Quiz states,
// without 'not-in-game': Trivia always plays every category).
export type TriviaPieceState = Exclude<PieceState, 'not-in-game'>

export type TriviaPiece = { categoryId: CategoryId; parts: number; partsPerPiece: number; state: TriviaPieceState }

function pieceOf(session: TriviaSession, playerId: string, categoryId: CategoryId, answerCount: number): TriviaPiece {
  const { partsPerPiece } = session.config
  const correct = session.answers
    .slice(0, answerCount)
    .filter((a) => a.playerId === playerId && a.categoryId === categoryId && a.isCorrect).length
  const parts = Math.min(correct, partsPerPiece)
  const state = parts === 0 ? 'locked' : parts >= partsPerPiece ? 'complete' : 'in-progress'
  return { categoryId, parts, partsPerPiece, state }
}

// One piece per category, in configuration order.
export function triviaKit(session: TriviaSession, playerId: string): TriviaPiece[] {
  return session.config.categoryIds.map((categoryId) =>
    pieceOf(session, playerId, categoryId, session.answers.length),
  )
}

// The four pieces. Not yet the end: the final question comes next (hasWon).
export function isKitComplete(session: TriviaSession, playerId: string): boolean {
  return triviaKit(session, playerId).every((piece) => piece.state === 'complete')
}

// The final question answered right: the Kit is complete and the game won.
export function hasWon(session: TriviaSession, playerId: string): boolean {
  return session.answers.some((a) => a.playerId === playerId && a.final && a.isCorrect)
}

// Four pieces, the final question still to answer right: each turn rolls the final die.
export function isInFinal(session: TriviaSession, playerId: string): boolean {
  return isKitComplete(session, playerId) && !hasWon(session, playerId)
}

export function questionsPlayed(session: TriviaSession, playerId: string): number {
  return session.answers.filter((a) => a.playerId === playerId).length
}

export type TriviaCategoryStats = { categoryId: CategoryId; correct: number; answered: number }

// Questions answered and answered correctly per category, in configuration order
// (the final result shows them next to each Kit piece).
export function triviaCategoryStats(session: TriviaSession, playerId: string): TriviaCategoryStats[] {
  return session.config.categoryIds.map((categoryId) => {
    const answers = session.answers.filter((a) => a.playerId === playerId && a.categoryId === categoryId)
    return { categoryId, correct: answers.filter((a) => a.isCorrect).length, answered: answers.length }
  })
}

// What the player's last answer did to their Kit, for the learning state:
// - 'part': a new part (`piece` after it; `pieceCompleted` when it was the last part);
// - 'already-complete': correct, in a category whose piece was already complete
//   (Normal: the question still helps the player learn);
// - 'none': wrong answer, nothing gained and nothing lost;
// - 'final': the final question, right (the Kit is complete: the game is won) or not (the
//   four pieces stay; the next turn brings a new final question).
// `kitCompleted` on a part: the fourth piece is done (the final question comes next).
export type TriviaReward =
  | { kind: 'part'; piece: TriviaPiece; pieceCompleted: boolean; kitCompleted: boolean }
  | { kind: 'already-complete'; piece: TriviaPiece }
  | { kind: 'final'; correct: boolean }
  | { kind: 'none' }

export function triviaRewardForLastAnswer(session: TriviaSession, playerId: string): TriviaReward {
  const index = session.answers.findLastIndex((a) => a.playerId === playerId)
  if (index === -1) return { kind: 'none' }
  if (session.answers[index].final) return { kind: 'final', correct: session.answers[index].isCorrect }
  if (!session.answers[index].isCorrect) return { kind: 'none' }
  const { categoryId } = session.answers[index]
  const before = pieceOf(session, playerId, categoryId, index)
  const after = pieceOf(session, playerId, categoryId, index + 1)
  if (before.state === 'complete') return { kind: 'already-complete', piece: after }
  return {
    kind: 'part',
    piece: after,
    pieceCompleted: after.state === 'complete',
    kitCompleted: isKitComplete(session, playerId),
  }
}
