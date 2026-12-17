import type { CSSProperties } from 'react'
import { LogOut, Play, WifiOff } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import PlayingMark from '@/components/quiz/PlayingMark'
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
import { useReorderAnimation } from '@/hooks/useReorderAnimation'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/question'
import type { PlayerColor } from '@/types/quiz'
import './trivia.css'
import { PLAYER_NAME_ONE_LINE, playerInitials } from '@/components/quiz/playerNames'

export type TriviaPlayerKit = {
  id: string
  name: string
  // 1-based, setup order (the list itself may be in turn order); index + 1 when absent.
  number?: number
  // One device: the player's identity colour for the game.
  color?: PlayerColor
  // The player's four Kit pieces, in Kit order.
  pieces: { category: Category; piece: TriviaPiece }[]
  // Several devices: this player cannot act now (connection lost, away too long, gone).
  away?: keyof typeof PLAYER_AWAY_TEXT
  // Their initial as the whole game shows it ("A2": the same on every screen); else worked
  // out from the players listed.
  label?: string
}

type TriviaPlayersPanelProps = {
  // Never sorted by progress (not a ranking). With `lead` (every multiplayer game since
  // 2026-12-10): turn order from the player whose turn it is (turnOrder, the engine's own
  // rotation); otherwise setup order.
  players: TriviaPlayerKit[]
  activePlayerId: string
  // One device (2026-11-24): the player whose turn it is leads the list, and from 1024px is
  // shown on their Kit (TriviaKitRow) instead of in this strip, which then lists the others,
  // in the order they play next. When the turn passes, the players glide to their new places.
  lead?: boolean
  // Below 1024px only, the player whose turn it is is on their Kit's band, under the others
  // (2026-11-25, Several devices before they took `lead` too, 2026-12-10).
  mobileLead?: boolean
}

// One device: the turn tracker — the game state in one glance. Every player appears
// once, in turn order from the player whose turn it is (see `lead`):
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
function TriviaPlayersPanel({ players, activePlayerId, lead = false, mobileLead = false }: TriviaPlayersPanelProps) {
  const activeIndex = Math.max(
    0,
    players.findIndex((p) => p.id === activePlayerId),
  )
  const listRef = useReorderAnimation<HTMLDivElement>(players.map((p) => p.id).join(' '))
  // Phones and tablets: each circle shows its player's initial (setup order decides "P3").
  const initials = playerInitials(
    [...players].sort((a, b) => (a.number ?? 0) - (b.number ?? 0)).map((p) => p.name),
  )
  const initialOf = (player: TriviaPlayerKit, index: number) => initials[(player.number ?? index + 1) - 1]

  return (
    <div
      ref={listRef}
      // Desktop: segments of at most 24rem, so two players do not stretch across the
      // whole screen (four fill it).
      className="trivia-tracker relative lg:max-w-[calc(var(--shown)*24rem)]"
      style={{ '--players': players.length, '--shown': lead ? Math.max(1, players.length - 1) : players.length, '--active': activeIndex } as CSSProperties}
    >
      <ul
        aria-label={TURN_TRACKER_LABEL}
        // Every player's row as tall as the tallest (2026-11-24): names are one line (then
        // "…"), so no row stands out (on desktop, one strip: the same by construction).
        // Phones and tablets (mobile review, 2026-11-24): every player in one row of compact
        // chips — the player whose turn it is is on their Kit just below (lead).
        className="grid auto-rows-fr gap-1 sm:gap-1.5 max-lg:grid-flow-col max-lg:auto-cols-fr lg:grid lg:auto-cols-fr lg:grid-flow-col lg:gap-0 lg:overflow-hidden lg:rounded-2xl lg:border-2 lg:border-border lg:bg-card"
      >
        {players.map((player, index) => {
          const active = player.id === activePlayerId
          const number = player.number ?? index + 1
          // One device, from 1024px: the player whose turn it is is shown on their Kit; here
          // for screen readers only, so the list still says whose turn it is.
          const onKit = lead && active
          const parts = player.pieces.reduce((sum, { piece }) => sum + piece.parts, 0)
          const total = player.pieces.reduce((sum, { piece }) => sum + piece.partsPerPiece, 0)
          const dim = player.away && 'opacity-60'
          const AwayIcon = player.away === 'left' ? LogOut : WifiOff
          return (
            <li
              key={player.id}
              aria-current={active ? 'true' : undefined}
              data-away={player.away}
              data-reorder-key={player.id}
              className={cn(
                // A long name never moves the mini Kit nor makes the row taller: it ends in
                // an ellipsis (2026-11-24; read whole, and whole in its tooltip).
                'flex items-center gap-x-2 gap-y-1 rounded-lg border-2 px-2 py-0.5 sm:py-1',
                // Phones and tablets: a chip, a container — its name only when the chip has
                // room for it, its mini Kit two by two when narrow (2026-11-24).
                'max-lg:@container max-lg:min-w-0 max-lg:gap-x-1.5 max-lg:px-1 max-lg:py-1 max-lg:@max-[6.5rem]:flex-col',
                // Desktop: segments of one strip, divided by a thin line.
                'lg:flex-col lg:items-stretch lg:gap-2 lg:rounded-none lg:border-0 lg:border-l lg:border-border lg:px-4 lg:py-3 lg:first:border-l-0',
                // A short window (under 50rem high, 2026-11-20): each player on one row — the
                // name, then "Playing now" or the mini Kit beside it, under it only when it
                // does not fit — so the game below has the height.
                // 2026-11-24: a little less air around the parts (not the text nor the icons),
                // so an ordinary name ("Alejandro") fits beside the mini Kit on one line.
                'h-short:lg:flex-row h-short:lg:items-center h-short:lg:gap-x-2 h-short:lg:gap-y-1 h-short:lg:px-3 h-short:lg:py-2',
                active
                  ? // The tint is mixed opaque, so the world behind never shows through.
                    'trivia-turn-in min-h-10 border-primary bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))]'
                  : // Not playing now (2026-12-17): a step back, a little ghosted.
                    'border-transparent bg-card opacity-90 saturate-[0.75]',
                // From 1024px on the Kit's band; below, on the Kit's own band too (2026-11-24).
                onKit && 'sr-only',
                // Several devices (2026-11-25): below 1024px only, on the Kit's band under
                // the others (desktop keeps every player in the strip).
                mobileLead && !lead && active && 'max-lg:sr-only',
                // The strip then starts with the next player: no divider before them.
                lead && index === 1 && 'lg:border-l-0',
              )}
            >
              {/* The name gives way (an ellipsis) to the mini Kit beside it, at every size
                  (2026-11-24). The whole name is still read. */}
              <span className="flex min-w-0 flex-1 items-center gap-2 h-short:lg:gap-1.5">
                <PlayerBadge
                  number={number}
                  color={player.color}
                  active={active}
                  label={initialOf(player, index)}
                  className={cn('size-6 text-sm sm:size-7 max-lg:size-7 lg:size-8 lg:text-base h-short:lg:size-7', dim)}
                />
                {player.away && (
                  <AwayIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground lg:hidden @min-[13rem]:hidden" />
                )}
                <span className="flex min-w-0 flex-1 items-baseline gap-x-1.5 leading-snug max-lg:@max-[13rem]:sr-only lg:text-lg 2xl:text-xl">
                  {/* A long name gives way ("Adriansss…", 2026-12-17); read whole. */}
                  <span title={player.name} className={cn('max-w-[10rem] min-w-0 font-semibold', PLAYER_NAME_ONE_LINE, dim)}>
                    {player.name !== defaultPlayerName(number) && (
                      <span className="sr-only">{defaultPlayerName(number)}: </span>
                    )}
                    {player.name}
                  </span>
                  {/* Phones: beside the name. Desktop: on the second line, where the other
                      players show their mini Kit (see below). */}
                  {active && (
                    <span className="shrink-0 text-base font-semibold whitespace-nowrap text-primary lg:hidden">
                      <span aria-hidden="true">· </span>
                      {PLAYING_NOW}
                    </span>
                  )}
                  {player.away && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-base font-semibold whitespace-nowrap text-muted-foreground">
                      <span aria-hidden="true">· </span>
                      <AwayIcon aria-hidden="true" className="size-4 shrink-0" />
                      {PLAYER_AWAY_TEXT[player.away]}
                    </span>
                  )}
                </span>
                {/* The overall figure is not shown (the pieces say it); screen readers get
                    it as a summary of the player, e.g. "3 of 8 Kit parts". */}
                <span className="sr-only">, {kitPartsText(parts, total)}</span>
                {active &&
                  (lead ? (
                    <PlayingMark className="lg:hidden" />
                  ) : (
                    <Play aria-hidden="true" className="size-4 shrink-0 fill-current text-primary lg:hidden" />
                  ))}
              </span>

              {/* A short window: the play icon only, beside the name (the words stay for
                  screen readers; the turn indicator, the tint and the filled number say it). */}
              {active && (
                <span className="hidden items-center gap-2 text-base font-semibold text-primary lg:inline-flex">
                  <Play aria-hidden="true" className="size-4 shrink-0 fill-current" />
                  <span className="h-short:lg:sr-only">{PLAYING_NOW}</span>
                </span>
              )}
              {!active && (
                // The mini Kit: one icon per category, in Kit order, each showing its
                // progress (and its full accessible name).
                <ul
                  aria-label={playerKitLabel(player.name)}
                  className={cn(
                    'ml-auto flex shrink-0 items-center gap-1 max-lg:@max-[10.5rem]:gap-0.5 max-lg:@max-[10.5rem]:[&_.trivia-kit-icon]:size-6 max-lg:@max-[8.5rem]:grid max-lg:@max-[8.5rem]:grid-cols-2 max-lg:@max-[6.5rem]:ml-0 lg:ml-0 lg:gap-1.5 h-short:lg:ml-auto h-short:lg:gap-0.5 h-short:lg:[&_.trivia-kit-icon]:size-7',
                    dim,
                  )}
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
      {!lead && <span aria-hidden="true" className="trivia-turn-indicator hidden lg:block" />}
    </div>
  )
}

export default TriviaPlayersPanel

// One device, while a question is open (2026-12-16/17): the other players on their own line
// above the player answering — each with their colour, their name (a long one gives way,
// "Adriansss…") and their mini Kit (the four category icons, no words) — a step quieter than
// the player answering. Decorative: the full list (TriviaPlayersPanel) stays for screen
// readers.
export function TriviaOthersStrip({ players }: { players: TriviaPlayerKit[] }) {
  // By setup number, as the list is sorted for them (it shows in turn order).
  const sorted = [...players].sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
  const initials = playerInitials(sorted.map((p) => p.name))
  const initialOf = (player: TriviaPlayerKit) => player.label ?? initials[sorted.indexOf(player)]
  // Phones, two players (2026-12-17): the one other player, alone in the room beside the
  // active card, a step larger than when three share it — still smaller than the active card.
  const single = players.length === 1
  return (
    // Phones (2026-12-17): the list is no box of its own (contents) — each chip joins the
    // active player's row (TriviaKitRow), so they fill its right side, then wrap to the right.
    <ul aria-hidden="true" className="flex max-w-full min-w-0 flex-wrap items-center justify-center gap-2 max-sm:contents lg:gap-3">
      {players.map((player, index) => (
        <li
          key={player.id}
          title={player.name}
          aria-hidden="true"
          // Not playing now: a step back (2026-12-17) — a little ghosted, never the ▶.
          // Desktop (2026-12-17): one size for every chip, whatever the name (lg:shrink-0).
          className={cn(
            'flex min-w-0 items-center gap-2 rounded-full border-2 border-border bg-card py-1 pr-2 pl-1 opacity-90 shadow-sm saturate-[0.75] lg:shrink-0 max-sm:shrink-0 max-sm:gap-0.5 max-sm:py-0.5 max-sm:pr-0.5 max-sm:pl-0.5',
            single && 'max-sm:gap-1 max-sm:py-1 max-sm:pr-1 max-sm:pl-1',
          )}
        >
          <PlayerBadge
            number={player.number ?? index + 1}
            color={player.color}
            label={initialOf(player)}
            className={cn('size-7 text-sm max-sm:size-5 max-sm:text-[0.625rem]', single && 'max-sm:size-6 max-sm:text-xs')}
          />
          {/* Phones: the circle with the initial says who; the name is in its tooltip. */}
          {/* Desktop: the name has a fixed room (a short name keeps it, a long one ends in
              "…"), so the mini Kits line up from chip to chip; whole in the tooltip. */}
          <span className="max-w-[7.5rem] min-w-0 truncate text-base font-semibold text-foreground/85 max-sm:hidden lg:w-[6.5rem] lg:max-w-none lg:shrink-0 xl:w-[7.5rem]">{player.name}</span>
          <ul
            className={cn(
              'flex shrink-0 items-center gap-1 max-sm:gap-0 [&_.trivia-kit-icon]:size-7 max-sm:[&_.trivia-kit-icon]:size-[0.9rem] max-sm:[&_.trivia-kit-icon]:border-[1.5px] max-sm:[&_.trivia-kit-icon_svg]:size-[0.6rem]',
              single && 'max-sm:gap-0.5 max-sm:[&_.trivia-kit-icon]:size-[1.15rem] max-sm:[&_.trivia-kit-icon_svg]:size-[0.75rem]',
            )}
          >
            {player.pieces.map(({ category, piece }) => (
              <TriviaKitPiece key={category.id} variant="mini" category={category} piece={piece} playerId={player.id} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
