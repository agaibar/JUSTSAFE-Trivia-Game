import { useEffect, useId, useState, type ReactNode } from 'react'
import { ChevronDown, MonitorSmartphone, Trophy, User, Users, type LucideIcon } from 'lucide-react'
import { formatCount, STAT_BREAKDOWN, STAT_LABELS } from '@/account/accountText'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import categories from '@/content/categories.json'
import { cn } from '@/lib/utils'
import type { CategoryCounts, ModeCounts, StatBreakdown, Statistics } from '@/types/account'
import type { CategoryId } from '@/types/question'
import { GAME_MODE_TEXT } from '@/components/game/gameText'

// One line of a breakdown: what it counts (icon, its colour) and how many. A mode's row is
// drawn like its button on Home (`tone`): Single Player solid, Multiplayer outlined.
type BreakdownRow = { key: string; label: string; icon: LucideIcon; disc?: string; tone?: 'solid' | 'outline'; value: number }
type Stat = { key: string; label: string; value: number; breakdown?: { title: string; rows: BreakdownRow[] }; won?: boolean }

const MODE_ROWS: { key: keyof ModeCounts; label: string; icon: LucideIcon; tone: 'solid' | 'outline' }[] = [
  { key: 'single', label: STAT_BREAKDOWN.single, icon: User, tone: 'solid' },
  { key: 'oneDevice', label: STAT_BREAKDOWN.oneDevice, icon: Users, tone: 'outline' },
  { key: 'multiDevice', label: STAT_BREAKDOWN.multiDevice, icon: MonitorSmartphone, tone: 'outline' },
]

const byMode = (modes: ModeCounts | undefined) => ({
  title: STAT_BREAKDOWN.byMode,
  rows: MODE_ROWS.map(({ key, label, icon, tone }) => ({ key, label, icon, tone, value: modes?.[key] ?? 0 })),
})

const byCategory = (counts: CategoryCounts | undefined, title: string) => ({
  title,
  rows: categories.map(({ id, name }) => ({
    key: id,
    label: name,
    icon: CATEGORY_ICONS[id as CategoryId] ?? FALLBACK_CATEGORY_ICON,
    disc: (CATEGORY_COLORS[id as CategoryId] ?? FALLBACK_CATEGORY_COLORS).band,
    value: counts?.[id] ?? 0,
  })),
})

function statsOf(
  section: { gamesPlayed: number; questionsAnswered: number; correctAnswers: number } & StatBreakdown,
  gamesWon?: number,
): Stat[] {
  return [
    {
      key: 'played',
      label: STAT_LABELS.gamesPlayed,
      value: section.gamesPlayed,
      breakdown: byMode(section.gamesByMode),
    },
    ...(gamesWon === undefined ? [] : [{ key: 'won', label: STAT_LABELS.gamesWon, value: gamesWon, won: true }]),
    {
      key: 'answered',
      label: STAT_LABELS.questionsAnswered,
      value: section.questionsAnswered,
      breakdown: byCategory(section.answeredByCategory, STAT_BREAKDOWN.answeredByCategory),
    },
    {
      key: 'correct',
      label: STAT_LABELS.correctAnswers,
      value: section.correctAnswers,
      breakdown: byCategory(section.correctByCategory, STAT_BREAKDOWN.correctByCategory),
    },
  ]
}

// The player's progress in concrete numbers (never percentages): one block for Trivia,
// one for the Quiz, each with the mode's mark from the set-up. Each card is a term and its
// value (screen readers hear "Games played, 12"); visually the number comes first, large.
// A figure already earned (above zero) is warmed with the JUSTSAFE ochre of rewards; zero
// stays neutral. The number itself says it: the colour is never the only cue. "Games won"
// stands slightly apart (a trophy, a warm ground) — personal progress, never a ranking.
//
// Games played, questions answered and correct answers each show a small breakdown (by
// mode; by category) while it is pointed at: under the mouse, while the card has the focus
// (keyboard), or after a tap on a touch screen until the next tap elsewhere. Nothing keeps
// one open: a single breakdown is shown at a time, so panels never pile up. Escape hides
// it (only it, not the Profile dialog around it), as for any content shown on hover.
function StatisticsCards({ stats }: { stats: Statistics }) {
  const [shown, setShown] = useState<string | null>(null)
  useEffect(() => {
    if (!shown) return
    // Caught before the dialog's own Escape (window, capture phase).
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      event.preventDefault()
      setShown(null)
    }
    // A tap (or click) outside every card hides it.
    const onPointer = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-stat-card]')) setShown(null)
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [shown])
  const open: OpenState = {
    shown,
    show: setShown,
    hide: (key) => setShown((current) => (current === key ? null : current)),
  }

  return (
    <div className="flex flex-col gap-6">
      <StatBlock
        id="trivia"
        title={GAME_MODE_TEXT.trivia}
        mark={<TriviaMark size="size-9" contained />}
        items={statsOf(stats.trivia, stats.trivia.gamesWon)}
        open={open}
      />
      <StatBlock id="quiz" title={GAME_MODE_TEXT.quiz} mark={<QuizMark size="size-9" />} items={statsOf(stats.quiz)} open={open} />
    </div>
  )
}

type OpenState = {
  // The one breakdown shown, if any.
  shown: string | null
  show: (key: string) => void
  // Hides it if it is still this one's.
  hide: (key: string) => void
}

type StatBlockProps = {
  id: string
  title: string
  // The mode's mark (decorative: the title says it).
  mark: ReactNode
  items: Stat[]
  open: OpenState
}

function StatBlock({ id, title, mark, items, open }: StatBlockProps) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="flex items-center gap-2 text-lg font-bold">
        {mark}
        {title}
      </h4>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((stat, index) => (
          <StatCard key={stat.key} stat={stat} openKey={`${id}-${stat.key}`} open={open} index={index} />
        ))}
      </dl>
    </section>
  )
}

const cardClass = (value: number, won?: boolean) =>
  cn(
    'flex h-full w-full flex-col-reverse justify-end gap-1 rounded-2xl border-2 px-4 py-3 text-left',
    value > 0 ? 'border-reward-border' : 'border-border',
    won ? 'bg-reward-surface' : 'bg-card',
  )

function StatCard({ stat, openKey, open, index }: { stat: Stat; openKey: string; open: OpenState; index: number }) {
  const panelId = useId()
  const { label, value, breakdown, won } = stat
  const number = (
    <dd className={cn('text-4xl leading-none font-extrabold tabular-nums', value > 0 && 'text-reward-foreground')}>
      {formatCount(value)}
    </dd>
  )
  if (!breakdown) {
    return (
      <div className={cardClass(value, won)}>
        <dt className="flex items-center gap-1.5 text-base leading-snug font-semibold text-muted-foreground">
          {won && <Trophy aria-hidden="true" className="size-4 shrink-0 text-reward-foreground" />}
          {label}
        </dt>
        {number}
      </div>
    )
  }
  const shown = open.shown === openKey
  return (
    <div
      data-stat-card
      className="relative"
      onPointerEnter={(event) => event.pointerType === 'mouse' && open.show(openKey)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && open.hide(openKey)}
      // Touch: a tap shows it (a hover would open and close at once).
      onPointerDown={(event) => event.pointerType !== 'mouse' && open.show(openKey)}
    >
      <dt className="sr-only">{label}</dt>
      <dd className="contents">
        {/* Focusable, so the keyboard shows it too; the breakdown is read as its description. */}
        <button
          type="button"
          aria-describedby={panelId}
          onFocus={() => open.show(openKey)}
          onBlur={() => open.hide(openKey)}
          className={cn(
            cardClass(value),
            'cursor-default hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
          )}
        >
          <span className="flex items-start justify-between gap-1 text-base leading-snug font-semibold text-muted-foreground">
            <span aria-hidden="true">{label}</span>
            <ChevronDown aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', shown && 'rotate-180')} />
          </span>
          <span className={cn('text-4xl leading-none font-extrabold tabular-nums', value > 0 && 'text-reward-foreground')}>
            {formatCount(value)}
          </span>
          {/* Its name for screen readers: the term, then the figure. */}
          <span className="sr-only">{`${label}, ${formatCount(value)}`}</span>
        </button>
        {/* The gap above the panel belongs to it (padding), so the mouse can move onto it. */}
        <div
          id={panelId}
          hidden={!shown}
          className={cn(
            'absolute top-full z-20 w-[max(100%,15rem)] pt-2',
            // Never past the screen's edge: the right-hand cards open to the left.
            index % 2 === 1 ? 'right-0' : 'left-0',
            index === 1 && 'sm:right-auto sm:left-0',
            index === 2 && 'sm:right-0 sm:left-auto',
          )}
        >
          <div className="rounded-2xl border-2 border-ink bg-card p-3 shadow-ink-sm">
            <p className="mb-2 text-sm font-bold text-muted-foreground">{breakdown.title}</p>
            <ul className="flex flex-col gap-1.5">
              {breakdown.rows.map(({ key, label: rowLabel, icon: Icon, disc, tone, value: count }) =>
                tone ? (
                  // A mode: like its button on Home (Single Player solid, Multiplayer outlined).
                  <li
                    key={key}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border-2 px-2.5 py-1.5 text-base font-semibold',
                      tone === 'solid'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-ink bg-card text-foreground',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{rowLabel}</span>
                    <span className="font-bold tabular-nums">{formatCount(count)}</span>
                  </li>
                ) : (
                  <li key={key} className="flex items-center gap-2 text-base">
                    <span
                      aria-hidden="true"
                      className={cn('grid size-7 shrink-0 place-items-center rounded-full text-white', disc)}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{rowLabel}</span>
                    <span className="font-bold tabular-nums">{formatCount(count)}</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </dd>
    </div>
  )
}

export default StatisticsCards
