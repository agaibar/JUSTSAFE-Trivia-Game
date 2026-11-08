import { useState } from 'react'
import { defaultPlayerName } from '@/components/quiz/quizText'
import { toggleOpen } from '@/history/gameReview'

// The open item of one level of a review (a player, a category; null: all closed), and
// the toggle of an item: opening one closes the other. The Profile's review and the Quiz
// result use the same rule.
export function useOneOpen(): [string | null, (id: string) => void] {
  const [openId, setOpenId] = useState<string | null>(null)
  return [openId, (id) => setOpenId((current) => toggleOpen(current, id))]
}

// "Player 2 — Juan", or "Player 2" when the name is the default one.
export const playerTitle = (name: string, number: number) =>
  name === defaultPlayerName(number) ? name : `${defaultPlayerName(number)} — ${name}`
