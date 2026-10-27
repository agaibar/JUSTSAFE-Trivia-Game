import { Dices, ListChecks } from 'lucide-react'
import { NO_GAMES_YET, savedGameLines } from '@/account/accountText'
import type { SavedGame } from '@/types/account'

// The last few saved games, newest first: what, when, how and the result, in words.
function RecentGames({ games }: { games: SavedGame[] }) {
  if (games.length === 0) return <p className="text-muted-foreground">{NO_GAMES_YET}</p>
  return (
    <ol className="flex flex-col gap-2">
      {games.map((game) => {
        const lines = savedGameLines(game)
        const Icon = game.gameType === 'trivia' ? Dices : ListChecks
        return (
          <li key={game.id} className="flex items-start gap-3 rounded-xl border-2 border-border bg-card p-3">
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary"
            >
              <Icon className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-bold">{lines.title}</span>
                <span className="text-base text-muted-foreground">{lines.date}</span>
              </p>
              <p className="text-base text-muted-foreground">{lines.mode}</p>
              <p className="text-base font-semibold">{lines.result}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default RecentGames
