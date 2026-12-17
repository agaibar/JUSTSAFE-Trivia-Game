import type { CSSProperties } from 'react'
import { LogOut, WifiOff } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { playerInitials } from '@/components/quiz/playerNames'
import PlayingMark from '@/components/quiz/PlayingMark'
import { defaultPlayerName, NO_ANSWERS_YET } from '@/components/quiz/quizText'
import type { Score } from '@/core/quiz/quizProgress'
import { cn } from '@/lib/utils'
import type { PlayerColor } from '@/types/quiz'
import { SETUP_TEXT } from '@/components/quiz/quizText'
import { PLAYER_AWAY_TEXT } from '@/components/trivia/triviaText'

// number: 1-based, setup order (the list is in turn order); index + 1 when absent.
// away: several devices, a player who cannot play now (connection lost, away too long, gone).
export type PlayerProgress = {
  id: string
  name: string
  number?: number
  color?: PlayerColor
  score: Score
  away?: keyof typeof PLAYER_AWAY_TEXT
}

type PlayersOverviewProps = {
  // Turn order from the player whose turn it is (2026-11-24: they come first, the others in
  // the order they play next — turnOrder, the engine's own rotation); never sorted by score:
  // progress information, not a ranking.
  players: PlayerProgress[]
  activePlayerId: string
}

// All players and their progress, always visible during a One Device game, as compact
// rows (colour · name · score) so the question stays high on a phone. The active player
// comes first and is marked by the ink border with its hard edge (V5.2), background, the
// gold play mark ("Playing now" is read) — never by colour alone.
function PlayersOverview({ players, activePlayerId }: PlayersOverviewProps) {
  // Phones and tablets (mobile review, 2026-11-25), as in Trivia: the others on one compact
  // row on top (their initial in their colour, their score as "2/3"; the name too where the
  // chip has room), the player answering under them, nearest the question, with their score
  // in full. Screen readers keep the list as it is (the player answering first).
  const bySetup = [...players].sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
  const labels = playerInitials(bySetup.map((p) => p.name))
  const labelOf = (id: string) => labels[bySetup.findIndex((p) => p.id === id)]
  const others = Math.max(1, players.length - 1)
  return (
    // Large screens (2026-11-20): every player on one row, so four players take one row and
    // the question below has the height. Each player one line: name and score (2026-11-24).
    <ul
      aria-label={SETUP_TEXT.players}
      // auto-rows-fr: every row exactly as tall as the others.
      style={{ '--others': `repeat(${others},minmax(0,1fr))` } as CSSProperties}
      className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-1.5 max-lg:grid-cols-(--others) sm:grid-cols-2 sm:gap-2 sm:max-lg:grid-cols-(--others) lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr"
    >
      {players.map((player, index) => {
        const active = player.id === activePlayerId
        const number = player.number ?? index + 1
        const { correct, answered } = player.score
        // Several devices: dimmed, with the reason as an icon (in words for screen readers).
        const AwayIcon = player.away === 'left' ? LogOut : WifiOff
        const dim = player.away && 'opacity-60'
        return (
          <li
            key={player.id}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-2 rounded-xl border-2 px-2 py-1',
              active ? 'max-lg:order-last max-lg:col-span-full' : '@container max-lg:gap-1.5 max-lg:px-1.5',
              // Opaque surfaces: the category world behind never shows through.
              // 2026-12-16: the active player leads (a little taller, larger name); the others
              // step back — a greyer surface and colours, still fully legible (AA).
              active
                ? 'min-h-12 border-ink bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] text-lg shadow-[0_3px_0_var(--ink)]'
                : 'border-border bg-[color-mix(in_oklab,var(--muted)_60%,var(--card))] text-foreground/85',
            )}
          >
            <PlayerBadge
              number={number}
              color={player.color}
              active={active}
              label={labelOf(player.id)}
              className={cn('size-7 text-sm', !active && 'saturate-[0.45]', active && 'size-8', dim)}
            />
            {player.away && <AwayIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
            {/* One line, the same in every row and at every size (2026-11-24): the name, then
                the score beside it. When both do not fit, the name gives way — as many
                characters as the room allows, then "…" — never the score, which never goes
                under it. The name is read whole, and whole in its tooltip; "Playing now" is
                read (the tint, the ink edge and the gold play mark show it). */}
            <span className="flex min-w-0 flex-1 items-baseline gap-x-2 leading-snug">
              <span title={player.name} className={cn('min-w-0 truncate font-semibold', dim, !active && 'max-lg:@max-[9rem]:sr-only')}>
                {player.name !== defaultPlayerName(number) && (
                  <span className="sr-only">{defaultPlayerName(number)}: </span>
                )}
                {player.name}
              </span>
              {active && <span className="sr-only">, Playing now</span>}
              {player.away && <span className="sr-only">, {PLAYER_AWAY_TEXT[player.away]}</span>}
              <span className={cn('shrink-0 text-base whitespace-nowrap text-muted-foreground', !active && 'max-lg:sr-only')}>
                {answered > 0 ? `${correct} correct of ${answered}` : NO_ANSWERS_YET}
              </span>
              {!active && (
                <span aria-hidden="true" className="shrink-0 text-base font-semibold whitespace-nowrap text-muted-foreground tabular-nums lg:hidden">
                  {correct}/{answered}
                </span>
              )}
            </span>
            {active && <PlayingMark />}
          </li>
        )
      })}
    </ul>
  )
}

export default PlayersOverview
