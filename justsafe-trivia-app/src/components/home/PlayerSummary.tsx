import { ChevronRight, LogIn } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAccount } from '@/account/accountContext'
import { formatCount, SIGN_IN_OR_CREATE, STAT_BREAKDOWN, STATISTICS_TITLE } from '@/account/accountText'
import { homeSummary, type HomeSummary } from '@/account/homeSummary'
import { useAccountStatistics } from '@/account/useAccountStatistics'
import { PLAYER_SUMMARY_TEXT as TEXT } from '@/app/appText'
import ProfileAvatar from '@/components/account/ProfileAvatar'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import { GAME_MODE_TEXT } from '@/components/game/gameText'
import { recordLines, VIEW_LAST_GAMES } from '@/history/historyText'
import { useLocalProfile } from '@/history/useLocalProfile'
import CATEGORIES from '@/content/categories.json'
import { cn } from '@/lib/utils'
import type { Statistics } from '@/types/account'
import type { CategoryId } from '@/types/question'

// Home's player summary, with or without an account: who I am (the way into the
// Profile), then — light pieces, not a card — my statistics (the Profile's, the way into
// it) and my last game (the way into its questions and answers). Everything else — the
// breakdowns, the last games — is in the Profile.

function usePlayerSummary(): HomeSummary {
  const { state } = useAccount()
  const local = useLocalProfile()
  const accountStatistics = useAccountStatistics(state.status === 'authenticated')
  return homeSummary({ account: state, local, accountStatistics })
}

// Above the title: avatar and name, one link-like button to the Profile; without an
// account, the way into one beside it.
export function PlayerIdentity() {
  const { openScreen } = useAccount()
  const summary = usePlayerSummary()
  // Nothing while the session is checked, so the page never switches under the player.
  if (summary.kind === 'checking') return null
  return (
    <PlayerIdentityView
      summary={summary}
      onOpenProfile={() => openScreen('profile')}
      onSignIn={() => openScreen('sign-in')}
    />
  )
}

// My statistics: the way into the Profile.
export function PlayerStatistics() {
  const { openScreen } = useAccount()
  const summary = usePlayerSummary()
  if (summary.kind === 'checking') return null
  return <PlayerStatisticsView summary={summary} onOpenProfile={() => openScreen('profile')} />
}

// My last game. onOpenGame: open the Profile on that game; onOpenRecent: on the last
// games kept (the Profile's own list).
type LastGameActions = { onOpenGame: (gameId: string) => void; onOpenRecent: () => void }

export function PlayerLastGame(actions: LastGameActions) {
  const summary = usePlayerSummary()
  if (summary.kind === 'checking') return null
  return <PlayerLastGameView summary={summary} {...actions} />
}

// Said only when it matters: an account whose email is not verified, or accounts that
// cannot be reached. ("Guest" and the Sign in link already say the rest.)
function statusText(summary: HomeSummary): string | null {
  if (summary.kind === 'account') return summary.emailVerified ? null : TEXT.emailNotVerified
  return summary.kind === 'unavailable' ? TEXT.unavailableStatus : null
}

const LINK =
  'inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

type IdentityProps = { summary: HomeSummary; onOpenProfile: () => void; onSignIn: () => void }

export function PlayerIdentityView({ summary, onOpenProfile, onSignIn }: IdentityProps) {
  const name = summary.name ?? TEXT.guestName
  const status = statusText(summary)
  return (
    // Phones: one compact row (smaller avatar, the status in small type under the name, a
    // smaller Sign in); from 640px the full size.
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 sm:gap-x-4 sm:gap-y-1">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpenProfile}
        className="group -mx-1.5 flex min-h-11 max-w-[calc(100%+0.75rem)] items-center gap-2 rounded-xl sm:gap-3 px-1.5 py-1 text-left transition-colors hover:bg-card/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ProfileAvatar name={name} className="size-8 border-2 text-sm sm:size-10 sm:text-base" />
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1 text-base leading-tight font-bold sm:text-lg">
            <span className="sr-only">{TEXT.openProfile} </span>
            <span className="truncate underline decoration-2 decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">
              {name}
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
          </span>
          {status && <span className="text-xs leading-tight text-muted-foreground sm:text-sm">{status}</span>}
        </span>
      </button>
      {summary.kind !== 'account' && (
        <button type="button" aria-haspopup="dialog" onClick={onSignIn} className={cn(LINK, 'gap-1.5 text-sm sm:gap-2 sm:text-base')}>
          <LogIn aria-hidden="true" className="hidden size-5 sm:block" />
          {SIGN_IN_OR_CREATE}
        </button>
      )}
    </div>
  )
}

// A piece of Home that opens something, set in the page itself (no card): a small
// heading with an arrow; on hover and focus a soft surface shows it is one target. (Its
// content is text only: it is a button.)
const PIECE =
  'group -mx-2 flex min-w-0 flex-col gap-2 rounded-2xl px-2 py-1.5 text-left transition-colors hover:bg-card/80 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

function PieceHeading({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
      <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">
        {children}
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-primary" />
    </span>
  )
}

const n = (value: number | undefined) => (value === undefined ? TEXT.loading : formatCount(value))

// Correct answers in a category: the Profile's figure, from Trivia and the Quiz together
// (the same games, by category).
function correctIn(stats: Statistics | undefined, id: string): number | undefined {
  if (!stats) return undefined
  return (stats.trivia.correctByCategory?.[id] ?? 0) + (stats.quiz.correctByCategory?.[id] ?? 0)
}

// How I am playing: games per game (the Quiz has no winner), then where my answers are
// right, by category (four across where there is room, else two: a container query, so
// it follows the space the page gives it). Everything else is in the Profile.
export function PlayerStatisticsView({ summary, onOpenProfile }: { summary: HomeSummary; onOpenProfile: () => void }) {
  const s = summary.statistics ?? undefined
  return (
    <button type="button" aria-haspopup="dialog" onClick={onOpenProfile} className={cn(PIECE, 'w-full')}>
      <PieceHeading>{STATISTICS_TITLE}</PieceHeading>
      <span className="flex w-full flex-col gap-2 lg:gap-3">
        {/* The games: side by side on phones and tablets, one per line on large screens. */}
        <span className="flex flex-wrap gap-x-6 gap-y-2 lg:flex-col lg:flex-nowrap">
          <GameFigures
            mark={<TriviaMark size="size-9" contained />}
            title={GAME_MODE_TEXT.trivia}
            figures={[
              [s?.trivia.gamesPlayed, TEXT.played],
              [s?.trivia.gamesWon, TEXT.won],
            ]}
          />
          <GameFigures
            mark={<QuizMark size="size-9" />}
            title={GAME_MODE_TEXT.quiz}
            figures={[[s?.quiz.gamesPlayed, TEXT.played]]}
          />
        </span>
        {/* Correct answers by category. Large screens: one under the other — the category's
            colour and icon, its name, the count (aligned on the right, easy to compare).
            Phones and tablets: one row of colour icon + count; the name stays for screen
            readers (and as the tooltip), the icon and colour are the categories' own. */}
        <span className="flex flex-col gap-1.5 border-t border-ink/10 pt-2 lg:pt-3">
          <span className="text-xs text-muted-foreground">{STAT_BREAKDOWN.correctByCategory}</span>
          <span className="grid grid-cols-4 items-center gap-x-3 gap-y-1.5 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-2.5">
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.id as CategoryId] ?? FALLBACK_CATEGORY_ICON
              const colors = CATEGORY_COLORS[category.id as CategoryId] ?? FALLBACK_CATEGORY_COLORS
              return (
                <span key={category.id} title={category.name} className="flex items-center gap-1.5 lg:contents">
                  <span
                    className={cn('grid size-7 shrink-0 place-items-center rounded-full text-white', colors.filled)}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="sr-only min-w-0 text-sm leading-tight font-semibold lg:not-sr-only">
                    {category.name}
                  </span>
                  <span className="text-base leading-none font-extrabold tabular-nums">
                    {n(correctIn(s, category.id))}
                  </span>
                </span>
              )
            })}
          </span>
        </span>
      </span>
    </button>
  )
}

// My last game, one line of the page that opens its questions and answers; beside it,
// with more than one game kept, a quiet link to the last games (the Profile's list).
export function PlayerLastGameView({ summary, onOpenGame, onOpenRecent }: { summary: HomeSummary } & LastGameActions) {
  const game = summary.lastGame
  const lines = game ? recordLines(game) : null
  return game && lines ? (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
      <button type="button" aria-haspopup="dialog" onClick={() => onOpenGame(game.id)} className={PIECE}>
        <PieceHeading>{TEXT.lastGame}</PieceHeading>
        <span className="flex items-center gap-2.5">
          {game.gameType === 'trivia' ? <TriviaMark size="size-9" contained /> : <QuizMark size="size-9" />}
          <span className="flex min-w-0 flex-col">
            <span className="leading-tight">
              <span className="font-bold">{lines.title}</span>
              <span className="text-muted-foreground"> · {lines.date}</span>
            </span>
            <span className="text-sm leading-snug text-muted-foreground">{lines.result}</span>
          </span>
        </span>
      </button>
      {summary.gamesKept > 1 && (
        <button type="button" aria-haspopup="dialog" onClick={onOpenRecent} className={cn(LINK, 'text-sm')}>
          {VIEW_LAST_GAMES}
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  ) : (
    <p className="text-base text-muted-foreground">{TEXT.noGames}</p>
  )
}

function GameFigures({
  mark,
  title,
  figures,
}: {
  mark: ReactNode
  title: string
  figures: [number | undefined, string][]
}) {
  return (
    <span className="flex items-center gap-2.5">
      {mark}
      <span className="flex flex-col">
        <span className="leading-tight font-bold">{title}</span>
        <span className="text-sm whitespace-nowrap text-muted-foreground">
          {figures.map(([value, word], i) => (
            <span key={word}>
              {i > 0 && ' · '}
              <span className="text-base font-extrabold text-reward-foreground tabular-nums">{n(value)}</span> {word}
            </span>
          ))}
        </span>
      </span>
    </span>
  )
}
