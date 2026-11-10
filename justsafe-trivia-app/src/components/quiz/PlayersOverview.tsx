import { Play } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { defaultPlayerName, NO_ANSWERS_YET } from '@/components/quiz/quizText'
import type { Score } from '@/core/quiz/quizProgress'
import { cn } from '@/lib/utils'
import { SETUP_TEXT } from '@/components/quiz/quizText'

export type PlayerProgress = { id: string; name: string; score: Score }

type PlayersOverviewProps = {
  // Setup order, never sorted: progress information, not a ranking.
  players: PlayerProgress[]
  activePlayerId: string
}

// All players and their progress, always visible during a One Device game, as compact
// rows (number · name · score) so the question stays high on a phone. The
// active player is marked by the ink border with its hard edge (V5.2), background,
// filled number, a play icon and the words "Playing now" in the same row — never by
// colour alone.
function PlayersOverview({ players, activePlayerId }: PlayersOverviewProps) {
  return (
    <ul aria-label={SETUP_TEXT.players} className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-2 sm:gap-2">
      {players.map((player, index) => {
        const active = player.id === activePlayerId
        const number = index + 1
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
            <PlayerBadge number={number} active={active} className="size-7 text-sm" />
            <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5 leading-snug">
              <span className="font-semibold [overflow-wrap:anywhere]">
                {player.name !== defaultPlayerName(number) && (
                  <span className="sr-only">{defaultPlayerName(number)}: </span>
                )}
                {player.name}
              </span>
              {active && (
                <span className="text-base font-semibold text-primary">
                  <span aria-hidden="true">· </span>Playing now
                </span>
              )}
              {/* Active row: the score goes on its own line (name · Playing now / score),
                  so a wrapped line never starts with a separator. */}
              <span className={cn('text-base text-muted-foreground', active && 'basis-full')}>
                {!active && <span aria-hidden="true">· </span>}
                {answered > 0 ? `${correct} correct of ${answered}` : NO_ANSWERS_YET}
              </span>
            </span>
            {active && <Play aria-hidden="true" className="size-4 shrink-0 fill-current text-primary" />}
          </li>
        )
      })}
    </ul>
  )
}

export default PlayersOverview
