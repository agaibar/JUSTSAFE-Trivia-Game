import type { CSSProperties } from 'react'
import { LogOut, Play, WifiOff } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { defaultPlayerName } from '@/components/quiz/quizText'
import TriviaKitPiece from '@/components/trivia/TriviaKitPiece'
import {
  kitPartsText,
  PLAYER_AWAY_TEXT,
  PLAYING_NOW,
  playerKitLabel,
  TURN_TRACKER_LABEL,
} from '@/components/trivia/triviaText'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/question'
import './trivia.css'

export type TriviaPlayerKit = {
  id: string
  name: string
  // The player's four Kit pieces, in Kit order.
  pieces: { category: Category; piece: TriviaPiece }[]
  // Several devices: this player cannot act now (connection lost, away too long, gone).
  away?: keyof typeof PLAYER_AWAY_TEXT
}

type TriviaPlayersPanelProps = {
  // Setup order, never sorted: progress information, not a ranking.
  players: TriviaPlayerKit[]
  activePlayerId: string
}

// One device: the turn tracker — the game state in one glance. Every player appears
// once, in setup order:
// - the player whose turn it is: number, name and "Playing now" (their own Kit is the
//   large one next to the game, so it is not repeated here);
// - the others: number, name and a mini Kit (four category icons, each drawn in its
//   progress — empty, half, complete — and with its full accessible name).
// Each player's overall progress is said to screen readers ("3 of 8 Kit parts"); on screen,
// the pieces show it. The active player is marked by background, border, a
// filled number, a play icon and the words — never colour alone; on desktop a turn
// indicator also slides to them when the turn passes.
// Several devices: a player who cannot act now is greyed out, like a control that cannot
// be used, and says why beside the name ("Connection lost", "Away"). They stay in the list.
function TriviaPlayersPanel({ players, activePlayerId }: TriviaPlayersPanelProps) {
  const activeIndex = Math.max(
    0,
    players.findIndex((p) => p.id === activePlayerId),
  )

  return (
    <div
      // Desktop: segments of at most 24rem, so two players do not stretch across the
      // whole screen (four fill it).
      className="trivia-tracker relative lg:max-w-[calc(var(--players)*24rem)]"
      style={{ '--players': players.length, '--active': activeIndex } as CSSProperties}
    >
      <ul
        aria-label={TURN_TRACKER_LABEL}
        className="flex flex-col gap-1 sm:gap-1.5 lg:grid lg:auto-cols-fr lg:grid-flow-col lg:gap-0 lg:overflow-hidden lg:rounded-2xl lg:border-2 lg:border-border lg:bg-card"
      >
        {players.map((player, index) => {
          const active = player.id === activePlayerId
          const number = index + 1
          const parts = player.pieces.reduce((sum, { piece }) => sum + piece.parts, 0)
          const total = player.pieces.reduce((sum, { piece }) => sum + piece.partsPerPiece, 0)
          const dim = player.away && 'opacity-60'
          const AwayIcon = player.away === 'left' ? LogOut : WifiOff
          return (
            <li
              key={player.id}
              aria-current={active ? 'true' : undefined}
              data-away={player.away}
              className={cn(
                'flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border-2 px-2 py-0.5 sm:py-1',
                // Desktop: segments of one strip, divided by a thin line.
                'lg:flex-col lg:items-stretch lg:gap-2 lg:rounded-none lg:border-0 lg:border-l lg:border-border lg:px-4 lg:py-3 lg:first:border-l-0',
                active
                  ? // The tint is mixed opaque, so the world behind never shows through.
                    'trivia-turn-in min-h-10 border-primary bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))]'
                  : 'border-transparent bg-card',
              )}
            >
              <span className="flex min-w-min flex-1 items-center gap-2">
                <PlayerBadge
                  number={number}
                  active={active}
                  className={cn('size-6 text-sm sm:size-7 lg:size-8 lg:text-base', dim)}
                />
                {/* The name never gets narrower than its longest word: when the mini Kit does
                    not fit beside it, the Kit moves under the name instead of squeezing it
                    letter by letter. (Names are at most 20 characters, so one always fits.) */}
                <span className="flex min-w-min flex-1 flex-wrap items-baseline gap-x-1.5 leading-snug lg:text-lg 2xl:text-xl">
                  <span className={cn('font-semibold', dim)}>
                    {player.name !== defaultPlayerName(number) && (
                      <span className="sr-only">{defaultPlayerName(number)}: </span>
                    )}
                    {player.name}
                  </span>
                  {/* Phones: beside the name. Desktop: on the second line, where the other
                      players show their mini Kit (see below). */}
                  {active && (
                    <span className="text-base font-semibold text-primary lg:hidden">
                      <span aria-hidden="true">· </span>
                      {PLAYING_NOW}
                    </span>
                  )}
                  {player.away && (
                    <span className="inline-flex items-center gap-1 text-base font-semibold text-muted-foreground">
                      <span aria-hidden="true">· </span>
                      <AwayIcon aria-hidden="true" className="size-4 shrink-0" />
                      {PLAYER_AWAY_TEXT[player.away]}
                    </span>
                  )}
                </span>
                {/* The overall figure is not shown (the pieces say it); screen readers get
                    it as a summary of the player, e.g. "3 of 8 Kit parts". */}
                <span className="sr-only">, {kitPartsText(parts, total)}</span>
                {active && <Play aria-hidden="true" className="size-4 shrink-0 fill-current text-primary lg:hidden" />}
              </span>

              {active && (
                <span className="hidden items-center gap-2 text-base font-semibold text-primary lg:inline-flex">
                  <Play aria-hidden="true" className="size-4 shrink-0 fill-current" />
                  {PLAYING_NOW}
                </span>
              )}
              {!active && (
                // The mini Kit: one icon per category, in Kit order, each showing its
                // progress (and its full accessible name).
                <ul
                  aria-label={playerKitLabel(player.name)}
                  className={cn('ml-auto flex shrink-0 items-center gap-1 lg:ml-0 lg:gap-1.5', dim)}
                >
                  {player.pieces.map(({ category, piece }) => (
                    <TriviaKitPiece
                      key={category.id}
                      variant="mini"
                      category={category}
                      piece={piece}
                      playerId={player.id}
                    />
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      {/* Desktop: the turn indicator, a bar that slides to the player whose turn it is. */}
      <span aria-hidden="true" className="trivia-turn-indicator hidden lg:block" />
    </div>
  )
}

export default TriviaPlayersPanel
