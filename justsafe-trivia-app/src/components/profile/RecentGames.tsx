import { ArrowLeft, ArrowRight, ChevronRight, Presentation } from 'lucide-react'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import { Button } from '@/components/ui/button'
import {
  BACK_TO_PROFILE,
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
    <section aria-labelledby="profile-recent-games" className="flex flex-col gap-4">
      <h3 id="profile-recent-games" className="text-xl font-bold">
        {RECENT_GAMES_TITLE}
      </h3>
      {latest ? <GameCard game={latest} onOpen={onOpenGame} /> : <p className="text-muted-foreground">{NO_RECENT_GAMES}</p>}
      {games.length > 1 && (
        <Button
          variant="outline"
          size="touch"
          className={`self-start ${WRAP}`}
          onClick={(event) => onViewAll(event.currentTarget)}
        >
          {VIEW_LAST_GAMES}
          <ArrowRight aria-hidden="true" />
        </Button>
      )}
    </section>
  )
}

// Without onBack (opened straight from Home) there is no back button here: the panel's
// own Back returns to Home.
type AllRecentGamesProps = { games: GameRecord[]; onOpenGame: OpenGame; onBack?: () => void }

// Every game kept on this device, newest first, in place of the Profile page.
export function AllRecentGames({ games, onOpenGame, onBack }: AllRecentGamesProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  return (
    <div className="flex flex-col gap-6">
      {onBack && (
        <Button variant="outline" size="touch" className={`self-start ${WRAP}`} onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          {BACK_TO_PROFILE}
        </Button>
      )}
      <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none">
        {LAST_GAMES_TITLE}
      </h3>
      <ol className="flex flex-col gap-2">
        {games.map((game) => (
          <li key={game.id}>
            <GameCard game={game} onOpen={onOpenGame} />
          </li>
        ))}
      </ol>
    </div>
  )
}

// One game in a few words: its mode mark (the set-up's), what, when, how, the result,
// and the way into its questions and answers.
function GameCard({ game, onOpen }: { game: GameRecord; onOpen: OpenGame }) {
  const lines = recordLines(game)
  // A session this device ran as its facilitator: told apart in words and with an icon.
  const facilitated = game.holderId === null
  return (
    <div className="flex flex-wrap items-start gap-3 rounded-xl border-2 border-border bg-card p-3">
      {game.gameType === 'trivia' ? <TriviaMark size="size-11" contained /> : <QuizMark size="size-11" />}
      <div className="flex min-w-0 flex-1 basis-48 flex-col">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold">{lines.title}</span>
          <span className="text-base text-muted-foreground">{lines.date}</span>
          {facilitated && <FacilitatorTag />}
        </p>
        <p className="text-base text-muted-foreground">{lines.mode}</p>
        <p className="text-base font-semibold">{lines.result}</p>
      </div>
      {/* Wraps under the lines when there is no room beside them (large text, phones). */}
      <Button
        variant="outline"
        className="h-auto min-h-11 self-center px-3 py-2 text-left text-base whitespace-normal"
        aria-label={`${SEE_QUESTIONS}: ${lines.title}, ${lines.date}${facilitated ? `, ${FACILITATED_SESSION.toLowerCase()}` : ''}`}
        onClick={(event) => onOpen(game, event.currentTarget)}
      >
        {SEE_QUESTIONS}
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  )
}

// A session this device facilitated: a small tag in words, with an icon (never colour alone).
export function FacilitatorTag() {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full border-2 border-input px-2 py-0.5 text-base font-semibold">
      <Presentation aria-hidden="true" className="size-4 shrink-0" />
      {FACILITATOR_LABEL}
    </span>
  )
}
