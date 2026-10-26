import { Play } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { defaultPlayerName } from '@/components/quiz/quizText'
import TriviaKitPiece from '@/components/trivia/TriviaKitPiece'
import { PLAYING_NOW, playerKitLabel } from '@/components/trivia/triviaText'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/question'
import './trivia.css'

export type TriviaPlayerKit = {
  id: string
  name: string
  // The player's four Kit pieces, in Kit order.
  pieces: { category: Category; piece: TriviaPiece }[]
}

type TriviaPlayersPanelProps = {
  // Setup order, never sorted: progress information, not a ranking.
  players: TriviaPlayerKit[]
  activePlayerId: string
}

// One device: the game state — every player and their whole Kit, always visible. The
// active player is highlighted (thick border, background, filled number, a play icon and
// "Playing now" — never colour alone), with a short glow when the turn passes to them;
// their Kit is the large one next to the game. Each other player shows a compact Kit:
// four mini pieces with icon and "0/2", "1/2" or a tick, and a full accessible name.
// - Phones and tablets: compact rows; the mini Kit sits beside the name, or under it for
//   a long name, so nothing scrolls sideways.
// - Desktop: a strip of player cards across the top, every card with its mini Kit.
function TriviaPlayersPanel({ players, activePlayerId }: TriviaPlayersPanelProps) {
  return (
    <ul aria-label="Players" className="flex flex-col gap-1 sm:gap-1.5 lg:grid lg:auto-cols-fr lg:grid-flow-col lg:gap-3">
      {players.map((player, index) => {
        const active = player.id === activePlayerId
        const number = index + 1
        return (
          <li
            key={player.id}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border-2 px-2 py-0.5 sm:py-1',
              'lg:flex-col lg:items-stretch lg:gap-2 lg:rounded-xl lg:p-3',
              active ? 'trivia-turn-in min-h-10 border-primary bg-primary/10' : 'border-transparent bg-card lg:border-border',
            )}
          >
            <span className="flex min-w-min flex-1 items-center gap-2">
              <PlayerBadge number={number} active={active} className="size-6 text-sm sm:size-7 lg:size-8 lg:text-base" />
              {/* The name never gets narrower than its longest word: when the mini Kit does
                  not fit beside it, the Kit moves under the name instead of squeezing it
                  letter by letter. (Names are at most 20 characters, so one always fits.) */}
              <span className="flex min-w-min flex-1 flex-wrap items-baseline gap-x-1.5 leading-snug lg:text-lg 2xl:text-xl">
                <span className="font-semibold">
                  {player.name !== defaultPlayerName(number) && (
                    <span className="sr-only">{defaultPlayerName(number)}: </span>
                  )}
                  {player.name}
                </span>
                {active && (
                  <span className="text-base font-semibold text-primary">
                    <span aria-hidden="true">· </span>
                    {PLAYING_NOW}
                  </span>
                )}
              </span>
              {active && <Play aria-hidden="true" className="size-4 shrink-0 fill-current text-primary" />}
            </span>
            {/* The player's Kit: compact but complete (all four pieces). The active
                player's large Kit is next to the game, so on a phone their row stays short;
                on desktop every card shows its mini Kit, as a full game state. */}
            <ul
              aria-label={playerKitLabel(player.name)}
              className={cn('ml-auto flex shrink-0 gap-1 lg:ml-0', active && 'hidden lg:flex')}
            >
              {player.pieces.map(({ category, piece }) => (
                <TriviaKitPiece key={category.id} variant="mini" category={category} piece={piece} playerId={player.id} />
              ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}

export default TriviaPlayersPanel
