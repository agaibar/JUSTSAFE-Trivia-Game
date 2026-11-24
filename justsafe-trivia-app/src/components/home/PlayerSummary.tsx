import { ChevronRight, LogIn, UserRound } from 'lucide-react'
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

// My statistics (games) and my correct answers by category: one way into the Profile.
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

// The account's state, in small type under the name: signed in (or the email still to
// verify), or accounts that cannot be reached. ("Guest" and the Sign in link already say
// the rest.)
function statusText(summary: HomeSummary): string | null {
  if (summary.kind === 'account') return summary.emailVerified ? TEXT.signedIn : TEXT.emailNotVerified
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
    // smaller Sign in); from 640px the full size. Large screens: the first of Home's three
    // pieces, under a small heading like the other two, the Sign in under the name.
    // min-w-0: a long name is cut with an ellipsis inside its piece, never runs past it.
    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 sm:gap-x-4 sm:gap-y-1 lg:flex-col lg:flex-nowrap lg:items-start lg:gap-y-1">
      {/* Level with the other two pieces' headings (their buttons' top padding). */}
      <span className="hidden min-h-4 items-center pt-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase lg:flex">
        {TEXT.playingAs}
      </span>
      {/* The identity: avatar and name on a soft, quiet surface (the page's own card
          colour), the account's state under the name. A guest's avatar is a person icon,
          not an initial: there is no account (and no photo) behind it. */}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpenProfile}
        className="group flex min-h-11 max-w-full items-center gap-2 rounded-full bg-card/70 py-1 pr-3 pl-1 text-left ring-1 ring-ink/10 transition-colors hover:bg-card sm:gap-2.5 sm:pr-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {summary.kind === 'account' || summary.name ? (
          <ProfileAvatar name={name} className="size-8 border-2 text-sm sm:size-10 sm:text-base" />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-primary/30 bg-secondary text-primary sm:size-10"
          >
            <UserRound className="size-4 sm:size-5" />
          </span>
        )}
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
      {/* Without an account: the way into one, secondary — quiet type, a thin underline. */}
      {summary.kind !== 'account' && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onSignIn}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-left text-sm font-semibold text-muted-foreground underline decoration-ink/25 underline-offset-4 transition-colors hover:text-primary hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <LogIn aria-hidden="true" className="size-4 shrink-0" />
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

// arrow: false for a piece that is informational on Home (the categories), so it does
// not suggest the same way into the Profile as the statistics.
function PieceHeading({ children, arrow = true }: { children: ReactNode; arrow?: boolean }) {
  return (
    <span className="flex min-h-4 items-center gap-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
      <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">
        {children}
      </span>
      {arrow && <ChevronRight aria-hidden="true" className="size-4 text-primary" />}
    </span>
  )
}

// The statistics and the categories (PlayerStatisticsView): one target — on hover and focus the soft surface
// and a hairline outline take in both halves as one area.
const STATISTICS_TARGET = 'hover:bg-card hover:ring-1 hover:ring-ink/10 focus-visible:bg-card'

const n = (value: number | undefined) => (value === undefined ? TEXT.loading : formatCount(value))

// Correct answers in a category: the Profile's figure, from Trivia and the Quiz together
// (the same games, by category).
function correctIn(stats: Statistics | undefined, id: string): number | undefined {
  if (!stats) return undefined
  return (stats.trivia.correctByCategory?.[id] ?? 0) + (stats.quiz.correctByCategory?.[id] ?? 0)
}

// One button, two halves (the second and third of Home's pieces on large screens, side by
// side with a thin line between them; one under the other below): how I am playing —
// games per game (the Quiz has no winner) — and where my answers are right, by category
// (the category's colour and icon with the count, four in a row on phones and tablets,
// two by two on large screens; the name stays for screen readers and as the tooltip).
// Everything else is in the Profile. On large screens the first half is as wide as one
// of Home's pieces (its column less the air before the button; the + 0.5rem: the button
// is drawn 0.5rem to the left of its content, -mx-2, at its column's width), so the line
// between the halves stays on the line between Home's columns.
export function PlayerStatisticsView({ summary, onOpenProfile }: { summary: HomeSummary; onOpenProfile: () => void }) {
  const s = summary.statistics ?? undefined
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpenProfile}
      className={cn(
        // A piece (PIECE) laid out as a grid of two halves, each with its own padding. The
        // air beside the line between the halves, clamp(1rem,2vw,2.25rem), is the same as
        // between Home's pieces (WelcomeView).
        'group -mx-2 grid w-full min-w-0 gap-y-[clamp(0.75rem,2.2svh,1.75rem)] rounded-2xl px-2 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring lg:flex-1 lg:grid-cols-[minmax(0,calc(50%_-_clamp(1rem,2vw,2.25rem)/2_+_0.5rem))_minmax(0,1fr)] lg:gap-y-0',
        STATISTICS_TARGET,
      )}
    >
      <span className="flex min-w-0 flex-col gap-2 py-1.5 lg:pr-[clamp(1rem,2vw,2.25rem)]">
        <PieceHeading>{STATISTICS_TITLE}</PieceHeading>
        {/* Side by side on phones and tablets, one per line on large screens. */}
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
      </span>
      {/* The thin line between the halves is only drawn: the whole button is the target. */}
      <span className="flex min-w-0 flex-col gap-2 py-1.5 lg:border-l lg:border-ink/15 lg:pl-[clamp(1rem,2vw,2.25rem)]">
        <PieceHeading arrow={false}>{STAT_BREAKDOWN.correctByCategory}</PieceHeading>
        <span className="grid grid-cols-[repeat(4,max-content)] items-center gap-x-4 gap-y-2 lg:grid-cols-[repeat(2,max-content)] lg:gap-x-5">
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.id as CategoryId] ?? FALLBACK_CATEGORY_ICON
            const colors = CATEGORY_COLORS[category.id as CategoryId] ?? FALLBACK_CATEGORY_COLORS
            return (
              <span key={category.id} title={category.name} className="flex items-center gap-2">
                <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-white', colors.filled)}>
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="sr-only">{category.name}</span>
                <span className="text-lg leading-none font-extrabold tabular-nums">{n(correctIn(s, category.id))}</span>
              </span>
            )
          })}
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
