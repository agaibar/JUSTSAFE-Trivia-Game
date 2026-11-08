// The review of a recorded game: Player → Category → questions. The one model every
// "Questions and answers" screen reads (Profile, Quiz result). Pure, so it is tested
// without React. A Single Player game is simply one player: the screen skips that level.
import type { GameRecord, RecordedQuestion } from '@/types/gameRecord'
import type { CategoryId } from '@/types/question'
import type { Player } from '@/types/quiz'

export type CategoryReview = {
  id: CategoryId
  name: string
  // This player's figures in the category.
  answered: number
  correct: number
  // This player's questions, in play order.
  questions: RecordedQuestion[]
}

export type PlayerReview = {
  player: Player
  // 1-based, in the game's order ("Player 2").
  number: number
  // Whose game this is on this device.
  isHolder: boolean
  // Every category of the game, in the game's order, also those with no questions.
  categories: CategoryReview[]
}

export function reviewOf(record: GameRecord): PlayerReview[] {
  return record.players.map((player, index) => ({
    player,
    number: index + 1,
    isHolder: player.id === record.holderId,
    categories: record.categories.map(({ id, name }) => {
      const questions = record.questions.filter((q) => q.playerId === player.id && q.categoryId === id)
      return { id, name, questions, answered: questions.length, correct: questions.filter((q) => q.isCorrect).length }
    }),
  }))
}

// The "Show incorrect answers only" filter.
export const onlyIncorrect = (questions: RecordedQuestion[]) => questions.filter((q) => !q.isCorrect)

// Several players: the one with the most correct answers, to point them out discreetly.
// Nobody on a tie (no player is singled out artificially) or when nobody answered right.
export function mostCorrect(players: { id: string; correct: number }[]): string | null {
  const best = Math.max(0, ...players.map((p) => p.correct))
  const top = players.filter((p) => p.correct === best)
  return best > 0 && top.length === 1 ? top[0].id : null
}

// One open item per level (a player, a category): opening one closes the other.
export const toggleOpen = (openId: string | null, id: string) => (openId === id ? null : id)
