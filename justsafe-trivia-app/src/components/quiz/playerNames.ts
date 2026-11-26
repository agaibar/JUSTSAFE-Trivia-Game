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

// The short label inside a player's colour circle on phones and tablets (mobile review,
// 2026-11-24): the circle is the player's identity, so it shows their initial, not their
// number. Default names ("Player 3") give "P3", wherever the player is in the list; an
// initial shared by two players gives their first two letters ("Al", "An"), and when those
// are shared too, the initial with the player's place in the list ("A2"). Decorative: the
// whole name is always read and in a title.
// defaultPlayerName(n), any n (quizText).
const DEFAULT_NAME = new RegExp(`^${defaultPlayerName(0).replace('0', String.raw`(\d+)`)}$`)

export function playerInitials(names: string[]): string[] {
  const letters = (name: string) => Array.from(name.trim())
  const fixed = names.map((name) => {
    const number = DEFAULT_NAME.exec(name.trim())?.[1]
    return number ? `P${number}` : name.trim() ? null : '?'
  })
  const first = names.map((name, i) => fixed[i] ?? letters(name)[0].toLocaleUpperCase())
  const second = (i: number) => first[i] + (letters(names[i])[1] ?? '').toLocaleLowerCase()
  return first.map((label, i) => {
    if (fixed[i] || first.filter((l, j) => l === label && !fixed[j]).length < 2) return label
    const two = second(i)
    const clash = first.some((l, j) => j !== i && !fixed[j] && l === label && second(j) === two)
    return letters(names[i]).length > 1 && !clash ? two : `${label}${i + 1}`
  })
}
