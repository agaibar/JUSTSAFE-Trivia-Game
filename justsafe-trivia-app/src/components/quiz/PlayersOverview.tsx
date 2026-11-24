import PlayerBadge from '@/components/quiz/PlayerBadge'
import PlayingMark from '@/components/quiz/PlayingMark'
import { defaultPlayerName, NO_ANSWERS_YET } from '@/components/quiz/quizText'
import type { Score } from '@/core/quiz/quizProgress'
import { cn } from '@/lib/utils'
import type { PlayerColor } from '@/types/quiz'
import { SETUP_TEXT } from '@/components/quiz/quizText'

// number: 1-based, setup order (the list is in turn order); index + 1 when absent.
export type PlayerProgress = { id: string; name: string; number?: number; color?: PlayerColor; score: Score }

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
  return (
    // Large screens (2026-11-20): every player on one row, so four players take one row and
    // the question below has the height. Each player one line: name and score (2026-11-24).
    <ul
      aria-label={SETUP_TEXT.players}
      // auto-rows-fr: every row exactly as tall as the others.
      className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr"
    >
      {players.map((player, index) => {
        const active = player.id === activePlayerId
        const number = player.number ?? index + 1
        const { correct, answered } = player.score
        return (
          <li
            key={player.id}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-2 rounded-xl border-2 px-2 py-1',
              // Opaque surfaces: the category world behind never shows through.
              active
                ? 'border-ink bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] shadow-[0_3px_0_var(--ink)]'
                : 'border-border bg-card',
            )}
          >
            <PlayerBadge number={number} color={player.color} active={active} className="size-7 text-sm" />
            {/* One line, the same in every row and at every size (2026-11-24): the name, then
                the score beside it. When both do not fit, the name gives way — as many
                characters as the room allows, then "…" — never the score, which never goes
                under it. The name is read whole, and whole in its tooltip; "Playing now" is
                read (the tint, the ink edge and the gold play mark show it). */}
            <span className="flex min-w-0 flex-1 items-baseline gap-x-2 leading-snug">
              <span title={player.name} className="min-w-0 truncate font-semibold">
                {player.name !== defaultPlayerName(number) && (
                  <span className="sr-only">{defaultPlayerName(number)}: </span>
                )}
                {player.name}
              </span>
              {active && <span className="sr-only">, Playing now</span>}
              <span className="shrink-0 text-base whitespace-nowrap text-muted-foreground">
                {answered > 0 ? `${correct} correct of ${answered}` : NO_ANSWERS_YET}
              </span>
            </span>
            {active && <PlayingMark />}
          </li>
        )
      })}
    </ul>
  )
}

export default PlayersOverview
