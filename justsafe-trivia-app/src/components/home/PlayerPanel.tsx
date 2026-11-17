import { ArrowRight, LogIn } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import { formatCount, SIGN_IN_OR_CREATE } from '@/account/accountText'
import { homeSummary, type HomeSummary } from '@/account/homeSummary'
import { useAccountStatistics } from '@/account/useAccountStatistics'
import { PLAYER_PANEL_TEXT as TEXT } from '@/app/appText'
import ProfileAvatar from '@/components/account/ProfileAvatar'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import { recordLines } from '@/history/historyText'
import { useLocalProfile } from '@/history/useLocalProfile'
import { cn } from '@/lib/utils'

const LINK =
  'inline-flex min-h-11 items-center gap-2 rounded-md px-1 font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

// Home: the state of the player's game at a glance — who is playing, three figures, the
// last games — and the way into the full Profile (or into an account, for guests). With
// or without an account; only data that already exists (account/homeSummary.ts).
function PlayerPanel() {
  const { state, openScreen } = useAccount()
  const local = useLocalProfile()
  const accountStatistics = useAccountStatistics(state.status === 'authenticated')
  const summary = homeSummary({ account: state, local, accountStatistics })
  // Nothing while the session is checked, so the panel never switches under the player.
  if (summary.kind === 'checking') return null
  return (
    <PlayerPanelView
      summary={summary}
      onOpenProfile={() => openScreen('profile')}
      onSignIn={() => openScreen('sign-in')}
    />
  )
}

type PlayerPanelViewProps = { summary: HomeSummary; onOpenProfile: () => void; onSignIn: () => void }

export function PlayerPanelView({ summary, onOpenProfile, onSignIn }: PlayerPanelViewProps) {
  const name = summary.name ?? TEXT.guestName
  const status =
    summary.kind === 'account'
      ? summary.emailVerified
        ? TEXT.signedInStatus
        : `${TEXT.signedInStatus} · ${TEXT.emailNotVerified}`
      : summary.kind === 'unavailable'
        ? TEXT.unavailableStatus
        : TEXT.guestStatus

  return (
    // Who is playing across the top; below, two columns when the panel is wide enough
    // (its container: WelcomeView): the figures, then the last games.
    <section
      aria-labelledby="home-player"
      className="card-game grid w-full gap-3 p-3 sm:p-4 @lg:grid-cols-2 @lg:gap-x-5"
    >
      <h2 className="sr-only" id="home-player">
        {TEXT.title}
      </h2>
      {/* Who is playing, and the way into the full Profile. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 @lg:col-span-2">
        <ProfileAvatar name={name} className="size-12 border-2 text-xl" />
        <div className="flex min-w-0 flex-1 basis-24 flex-col">
          <p className="truncate text-lg leading-tight font-bold">{name}</p>
          <p className="text-sm text-muted-foreground">{status}</p>
        </div>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpenProfile}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-ink bg-card px-3 font-bold transition-colors hover:bg-secondary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {TEXT.openProfile}
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <Figures summary={summary} />
        {summary.kind !== 'account' && (
          <button type="button" aria-haspopup="dialog" onClick={onSignIn} className={cn(LINK, 'self-start text-base')}>
            <LogIn aria-hidden="true" className="size-5" />
            {SIGN_IN_OR_CREATE}
          </button>
        )}
      </div>

      <RecentList summary={summary} />
    </section>
  )
}

function Figures({ summary }: { summary: HomeSummary }) {
  const { figures } = summary
  const items = [
    { label: TEXT.gamesPlayed, value: figures?.gamesPlayed },
    { label: TEXT.triviaWins, value: figures?.triviaWins },
    { label: TEXT.correctAnswers, value: figures?.correctAnswers },
  ]
  return (
    <div className="flex flex-col gap-1">
      <dl aria-label={TEXT.figuresLabel} className="grid grid-cols-3 gap-2">
        {items.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-0.5 rounded-xl border-2 border-border bg-background/60 px-2 py-1.5 text-center sm:px-3"
          >
            <dt className="text-sm leading-tight text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                'text-2xl leading-none font-extrabold tabular-nums',
                value !== undefined && value > 0 && 'text-reward-foreground',
              )}
            >
              {value === undefined ? (
                <span className="text-base font-semibold text-muted-foreground">{TEXT.loading}</span>
              ) : (
                formatCount(value)
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">
        {summary.source === 'account' ? TEXT.savedToAccount : TEXT.onThisDevice}
      </p>
    </div>
  )
}

// The last games kept on this device (three on large screens, two on phones). The full
// list and each game's questions and answers are in the Profile.
function RecentList({ summary }: { summary: HomeSummary }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-base font-bold">{TEXT.recentTitle}</h3>
      {summary.recent.length === 0 ? (
        <p className="text-base text-muted-foreground">{TEXT.noGames}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {summary.recent.map((game, index) => {
            const lines = recordLines(game)
            return (
              <li key={game.id} className={cn('flex items-center gap-2.5', index >= 2 && 'hidden [@media(min-height:46rem)]:lg:flex')}>
                {game.gameType === 'trivia' ? <TriviaMark size="size-9" contained /> : <QuizMark size="size-9" />}
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-base leading-tight">
                    <span className="font-bold">{lines.title}</span>
                    <span className="text-sm text-muted-foreground">{lines.date}</span>
                  </p>
                  <p className="text-sm leading-snug text-muted-foreground">{lines.result}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default PlayerPanel
