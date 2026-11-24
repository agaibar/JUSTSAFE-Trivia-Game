// The names the set-up starts with. Coming back to the set-up keeps the previous names;
// otherwise "Player 1"… "Player 4" — except that a signed-in account suggests its display
// name for Player 1 (the account holder). Always editable: a facilitator may type
// someone else's name for this game.
import { defaultPlayerName } from '@/components/quiz/quizText'

export const NAME_MAX_LENGTH = 20

// A player's name in a card or row (2026-11-24): always one line, never broken; as many
// characters as the room allows, then "…" — the card keeps its size. Read whole by screen
// readers (the text is all there, only clipped); give the element a title with the name.
export const PLAYER_NAME_ONE_LINE = 'truncate'

// Under Player 1's name when signed in.
export const PLAYER_ONE_SAVED = "Player 1's results are saved to your account."

export function initialPlayerNames(
  count: number,
  previous: { name: string }[] | undefined,
  accountName: string | undefined,
): string[] {
  return Array.from({ length: count }, (_, i) => {
    const kept = previous?.[i]?.name
    if (kept) return kept
    if (i === 0 && accountName?.trim()) return accountName.trim().slice(0, NAME_MAX_LENGTH)
    return defaultPlayerName(i + 1)
  })
}

// The account's name arrived after the set-up opened (the session was still being
// checked): use it for Player 1 only if nobody has typed a name there yet.
export function withAccountName(names: string[], accountName: string | undefined): string[] {
  if (!accountName?.trim() || names[0] !== defaultPlayerName(1)) return names
  return [accountName.trim().slice(0, NAME_MAX_LENGTH), ...names.slice(1)]
}
