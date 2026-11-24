import type { CSSProperties } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { kitPieceLabel, PIECE_COMPLETE_SHORT, shortPieceProgress } from '@/components/trivia/triviaText'
import type { TriviaPiece, TriviaPieceState } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/question'
import './trivia.css'

// What the last answer did to this piece, while its learning state is shown: a short
// pop for a new part, a bigger one with a golden glow for a completed piece.
export type KitPieceHighlight = 'part' | 'complete'

type TriviaKitPieceProps = {
  category: Category
  piece: TriviaPiece
  // Whose Kit this piece belongs to (One device: every player has their own).
  playerId: string
  // 'full': the active Kit row · 'mini': one icon of another player's Kit (players panel).
  variant: 'full' | 'mini'
  highlight?: KitPieceHighlight
  // The category being played now.
  active?: boolean
}

// Each state differs by border style, fill, the parts dots and a tick — never by colour
// alone: 0 parts dashed and neutral, a part solid and highlighted (the large piece fills
// up to its parts, see trivia.css), complete gold with a tick.
const STATE_STYLES: Record<TriviaPieceState, string> = {
  locked: 'border-dashed border-input bg-card text-muted-foreground',
  'in-progress': 'border-reward-border bg-reward-surface text-reward-foreground',
  complete: 'border-reward-border bg-reward text-foreground shadow-sm',
}

// One Resilience Kit piece. The full piece shows the category icon and the progress as
// text ("0/2", "1/2", or a tick / "Complete"); the mini one is the icon alone, its state
// drawn by its outline and fill. Both have the full accessible name
// ("Climate Justice: 1 of 2 parts"). The data attributes identify the piece on screen,
// so later animations can find where a reward lands.
function TriviaKitPiece({ category, piece, playerId, variant, highlight, active = false }: TriviaKitPieceProps) {
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  const complete = piece.state === 'complete'
  const data = {
    // 'full' marks the piece a reward flies to (the Kit of the player who answered).
    'data-kit-piece': variant,
    'data-player-id': playerId,
    'data-category-id': category.id,
    'data-state': piece.state,
    'data-parts': piece.parts,
  }

  if (variant === 'mini') {
    // 0/2 dashed and faded · 1/2 solid in its colour, half filled · 2/2 filled with a
    // gold ring and a medal (trivia.css). Never colour alone: outline, fill and medal.
    return (
      <li
        {...data}
        data-category={category.id}
        className="trivia-kit-icon trivia-cat relative grid size-7 shrink-0 place-items-center rounded-full lg:size-9"
      >
        <span className="sr-only">{kitPieceLabel(category.name, piece)}</span>
        <Icon aria-hidden="true" className="relative size-4 lg:size-5" strokeWidth={2.25} />
        {complete && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -bottom-1 grid size-3.5 place-items-center rounded-full border border-reward-border bg-reward text-foreground lg:size-4"
          >
            <Check className="size-2.5 lg:size-3" strokeWidth={4} />
          </span>
        )}
      </li>
    )
  }

  return (
    <li
      {...data}
      data-category={category.id}
      data-active={active || undefined}
      style={{ '--parts-share': `${(piece.parts / Math.max(1, piece.partsPerPiece)) * 100}%` } as CSSProperties}
      className={cn(
        'trivia-kit-piece trivia-cat relative flex min-w-0 items-center justify-center rounded-xl border-2 px-1 py-1 sm:justify-start sm:px-2 sm:py-1.5',
        // Desktop side column (2026-11-20): two pieces per row, each a small tile — the
        // icon and its parts on top, the whole name under them (two lines if it needs) —
        // so the four take half the height of a list and the Kit above stays large.
        'lg:items-stretch lg:px-1.5 lg:py-2 h-short:lg:py-1.5',
        STATE_STYLES[piece.state],
        highlight === 'part' && 'trivia-kit-gain',
        highlight === 'complete' && 'trivia-kit-complete',
      )}
    >
      <span className="sr-only">{kitPieceLabel(category.name, piece)}</span>
      <span
        aria-hidden="true"
        className="relative flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 sm:flex-nowrap sm:gap-2 lg:grid lg:w-full lg:grid-cols-[auto_minmax(0,1fr)] lg:content-start lg:items-center lg:gap-x-2 lg:gap-y-1"
      >
        {/* Not started: the icon keeps its category colour (waiting, not switched off). */}
        <Icon
          className={cn(
            'size-5 shrink-0 lg:size-7',
            piece.state === 'locked' && 'text-[color:var(--cat)]',
          )}
        />
        <span className="flex min-w-0 flex-col sm:items-start lg:contents">
          {/* Wraps (never truncated): the whole name stays visible. A short screen below
              desktop (a phone held sideways) keeps the phone's compact bar: icon and parts
              (the full label is read by screen readers). */}
          <span className="hidden text-sm leading-tight font-semibold text-foreground [overflow-wrap:anywhere] sm:block max-lg:[@media(max-height:32rem)]:hidden lg:order-last lg:col-span-2 lg:text-base lg:hyphens-auto lg:[overflow-wrap:normal] 2xl:text-lg">
            {category.name}
          </span>
          <span className="flex items-center gap-1 text-sm leading-tight font-bold lg:gap-1.5 lg:text-base 2xl:text-lg">
            <Parts piece={piece} />
            {complete ? (
              <>
                <Check className="size-4 shrink-0 sm:hidden" strokeWidth={3} />
                <span className="hidden sm:inline">{PIECE_COMPLETE_SHORT}</span>
              </>
            ) : (
              shortPieceProgress(piece)
            )}
          </span>
        </span>
      </span>
      {/* The tick badge: completion seen without reading the text. */}
      {complete && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground"
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      )}
    </li>
  )
}

// One dot per part, filled when earned (from 640px; the text says the same).
function Parts({ piece }: { piece: TriviaPiece }) {
  return (
    <span className="hidden items-center gap-0.5 sm:flex">
      {Array.from({ length: piece.partsPerPiece }, (_, i) => (
        <span
          key={i}
          className={cn('size-2 rounded-full border border-current lg:size-2.5', i < piece.parts && 'bg-current')}
        />
      ))}
    </span>
  )
}

export default TriviaKitPiece
