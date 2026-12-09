import { BACK_TO_LAST_GAMES, BACK_TO_PROFILE, LAST_GAMES_TITLE, SEE_QUESTIONS } from '@/history/historyText'

// A page of the Profile panel shown in place of the Profile's own page: its title and its
// one Back in the panel's top bar (never a second Back in the content, 2026-12-09).
// back null: Back closes the panel (the page was opened straight from Home). backLabel:
// where Back goes, when not simply "Back". key: each page opens at its top.
export type ProfilePage = {
  key: 'last-games' | 'questions'
  title: string
  back: (() => void) | null
  backLabel?: string
}

// Where each level was opened from: its button inside the Profile, or null (from Home).
type Level = { opener: HTMLButtonElement | null }

// The page for the levels open: a game's questions and answers over Last 10 games over
// the Profile's page. Pure, so every entry point is tested.
// Questions and answers: Back returns to the level it was opened from, said in its label
// ("Back to last 10 games" or "Back to Profile"); opened from Home, plain Back goes home.
export function profilePage(
  all: Level | null,
  reviewing: Level | null,
  go: { closeAll: () => void; closeReview: () => void },
): ProfilePage | null {
  if (reviewing) {
    return {
      key: 'questions',
      title: SEE_QUESTIONS,
      back: reviewing.opener ? go.closeReview : null,
      backLabel: reviewing.opener ? (all ? BACK_TO_LAST_GAMES : BACK_TO_PROFILE) : undefined,
    }
  }
  if (all) return { key: 'last-games', title: LAST_GAMES_TITLE, back: all.opener ? go.closeAll : null }
  return null
}
