import { ArrowRight, ChevronRight, Presentation } from 'lucide-react'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import { Button } from '@/components/ui/button'
import {
  FACILITATED_SESSION,
  FACILITATOR_LABEL,
  LAST_GAMES_TITLE,
  NO_RECENT_GAMES,
  RECENT_GAMES_TITLE,
  recordLines,
  SEE_QUESTIONS,
  VIEW_LAST_GAMES,
} from '@/history/historyText'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { GameRecord } from '@/types/gameRecord'

// Opens a game's questions and answers, or the list of all recent games (the button
// pressed is passed, so focus returns to it).
export type OpenGame = (game: GameRecord, opener: HTMLButtonElement) => void

// Long labels wrap (Extra large text on phones) instead of overflowing.
const WRAP = 'h-auto min-h-14 py-3 text-left whitespace-normal'

type RecentGamesProps = {
  games: GameRecord[]
  onOpenGame: OpenGame
  onViewAll: (opener: HTMLButtonElement) => void
}

// The Profile's one history section, "Recent games": the latest game, and the way to all
// the games kept.
// The same with or without an account (the games are this device's).
export function RecentGames({ games, onOpenGame, onViewAll }: RecentGamesProps) {
  const [latest] = games
  return (
    // Large screens (the Profile's wide dialog): the way to all the games on the heading's
    // row, the latest game across the width under them (its lines never squeezed).
    <section
      aria-labelledby="profile-recent-games"
      className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-2"
    >
      <h3 id="profile-recent-games" className="text-xl font-bold lg:col-start-1 lg:row-start-1">
        {RECENT_GAMES_TITLE}
      </h3>
      <div className="min-w-0 lg:col-span-2 lg:row-start-2">
        {latest ? <GameCard game={latest} onOpen={onOpenGame} wide /> : <p className="text-muted-foreground">{NO_RECENT_GAMES}</p>}
      </div>
      {games.length > 1 && (
        <Button
          variant="outline"
          size="touch"
          className={`self-start lg:col-start-2 lg:row-start-1 lg:min-h-12 lg:self-center lg:py-2 ${WRAP}`}
          onClick={(event) => onViewAll(event.currentTarget)}
        >
          {VIEW_LAST_GAMES}
          <ArrowRight aria-hidden="true" />
        </Button>
      )}
    </section>
  )
}

type AllRecentGamesProps = { games: GameRecord[]; onOpenGame: OpenGame }

// Every game kept on this device, newest first, in place of the Profile page: its own
// page, from Home or from the Profile (2026-11-23). Its title ("Last 10 games") and its
// one Back are the panel's top bar (ProfilePanel), so Back returns to where it was opened
// from; here, only the list (focused as it appears, named by that title).
export function AllRecentGames({ games, onOpenGame }: AllRecentGamesProps) {
  const listRef = useFocusOnMount<HTMLOListElement>()
  return (
    // Large screens (the wide dialog): the games in two columns, so the list is seen at
    // once (2026-11-20). Every card as tall as the tallest (2026-11-23): a Trivia game's
    // longer result never makes its card stand out from the others.
    <ol
      ref={listRef}
      tabIndex={-1}
      aria-label={LAST_GAMES_TITLE}
      className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 outline-none lg:grid-cols-2 lg:gap-x-3 h-short:lg:gap-y-1.5"
    >
      {games.map((game) => (
        <li key={game.id} className="flex">
          <GameCard game={game} onOpen={onOpenGame} compact />
        </li>
      ))}
    </ol>
  )
}

// One game in a few words: its mode mark (the set-up's), what, when, how, the result,
// and the way into its questions and answers. Always the same three short lines
// (recordLines), so every card has the same height, here and in the list.
// `wide`: the Profile's latest game, across the width on large screens: how it was played
// and its result on one line.
// `compact`: the list of Last 10 games, a little less air in each card on a short window
// (2026-11-24), so the whole list is seen on a laptop.
function GameCard({ game, onOpen, wide = false, compact = false }: { game: GameRecord; onOpen: OpenGame; wide?: boolean; compact?: boolean }) {
  const lines = recordLines(game)
  // A session this device ran as its facilitator: told apart in words and with an icon.
  const facilitated = game.holderId === null
  return (
    // A little tighter than a text block (2026-11-23), so more games are seen at once; the
    // text keeps its size.
    // Phones (mobile review, 2026-11-24): one row — the mark, the lines (mode and result on
    // one line), and the arrow alone in a 44px button (its name still "See questions: …").
    <div className={cn('flex w-full flex-wrap items-start gap-3 rounded-xl border-2 border-border bg-card px-3 py-2.5 max-sm:flex-nowrap max-sm:items-center max-sm:gap-2.5 max-sm:py-2', compact && 'h-short:lg:py-1.5')}>
      {game.gameType === 'trivia' ? <TriviaMark size="size-11" contained /> : <QuizMark size="size-11" />}
      <div className="flex min-w-0 flex-1 basis-48 flex-col leading-snug max-sm:basis-auto">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold">{lines.title}</span>
          <span className="text-base text-muted-foreground">{lines.date}</span>
          {/* The list on large screens: the tag on the result's line instead (below). */}
          {facilitated && <FacilitatorTag className={cn(compact && 'lg:hidden')} />}
        </p>
        <div className={cn('max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-2', wide && 'lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-3')}>
          <p className="text-base text-muted-foreground">{lines.mode}</p>
          {/* Facilitated (2026-11-26): the tag says it; no second line saying it again. */}
          {!facilitated && <p className="text-base font-semibold">{lines.result}</p>}
          {/* The list of Last 10 games, large screens (2026-11-26): beside the title and date
              the tag wrapped to a second line, and as every card is as tall as the tallest,
              all of them grew. On the line a facilitated game leaves free, one line high. */}
          {facilitated && compact && <FacilitatorTag className="hidden lg:flex lg:py-0 lg:leading-5" />}
        </div>
      </div>
      {/* Wraps under the lines when there is no room beside them (large text, phones). */}
      <Button
        variant="outline"
        className="h-auto min-h-11 self-center px-3 py-2 text-left text-base whitespace-normal max-sm:size-11 max-sm:shrink-0 max-sm:p-0"
        aria-label={`${SEE_QUESTIONS}: ${lines.title}, ${lines.date}${facilitated ? `, ${FACILITATED_SESSION.toLowerCase()}` : ''}`}
        onClick={(event) => onOpen(game, event.currentTarget)}
      >
        <span className="max-sm:sr-only">{SEE_QUESTIONS}</span>
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  )
}

// A session this device facilitated: a small tag in words, with an icon (never colour alone).
export function FacilitatorTag({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex w-fit items-center gap-1 rounded-full border-2 border-input px-2 py-0.5 text-base font-semibold', className)}>
      <Presentation aria-hidden="true" className="size-4 shrink-0" />
      {FACILITATOR_LABEL}
    </span>
  )
}
