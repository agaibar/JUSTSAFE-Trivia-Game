import type { CSSProperties } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { kitPieceLabel, shortPieceProgress } from '@/components/trivia/triviaText'
import type { TriviaPiece, TriviaPieceState } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/question'
import './trivia.css'

// What the last answer did to this piece, while its learning state is shown: a short
// pop for a new part, a bigger one with a golden glow for a completed piece. (The future
// "piece flies to the Kit" animation will start from the same event.)
export type KitPieceHighlight = 'part' | 'complete'

type TriviaKitPieceProps = {
  category: Category
  piece: TriviaPiece
  // Whose Kit this piece belongs to (One device: every player has their own).
  playerId: string
  // 'full': the active Kit row · 'mini': a compact piece in another player's Kit.
  variant: 'full' | 'mini'
  highlight?: KitPieceHighlight
}

// Each state differs by border style, fill, the parts dots and a tick — never by colour
// alone: 0 parts dashed and neutral, a part solid and highlighted (the large piece fills
// up to its parts, see trivia.css), complete gold with a tick.
const STATE_STYLES: Record<TriviaPieceState, string> = {
  locked: 'border-dashed border-input bg-card text-muted-foreground',
  'in-progress': 'border-reward-border bg-reward-surface text-reward-foreground',
  complete: 'border-reward-border bg-reward text-foreground shadow-sm',
}

// One Resilience Kit piece. Both variants show the category icon and the progress as
// text ("0/2", "1/2", or a tick / "Complete"), and have the full accessible name
// ("Climate Justice: 1 of 2 parts"). The data attributes identify the piece on screen,
// so later animations can find where a reward lands.
function TriviaKitPiece({ category, piece, playerId, variant, highlight }: TriviaKitPieceProps) {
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
    return (
      <li
        {...data}
        className={cn(
          'flex items-center rounded-md border px-0.5 py-0.5 text-xs leading-tight font-bold sm:px-1 lg:px-1.5 lg:py-1 lg:text-sm',
          STATE_STYLES[piece.state],
        )}
      >
        <span className="sr-only">{kitPieceLabel(category.name, piece)}</span>
        {/* Narrow on purpose: four of them fit beside a name on a 320px screen. */}
        <span aria-hidden="true" className="flex items-center gap-px lg:gap-1">
          <Icon className="size-3 shrink-0 lg:size-4" />
          {complete ? <Check className="size-3.5 shrink-0" strokeWidth={3} /> : shortPieceProgress(piece)}
        </span>
      </li>
    )
  }

  return (
    <li
      {...data}
      data-category={category.id}
      style={{ '--parts-share': `${(piece.parts / Math.max(1, piece.partsPerPiece)) * 100}%` } as CSSProperties}
      className={cn(
        'trivia-kit-piece trivia-cat relative flex min-w-0 items-center justify-center rounded-xl border-2 px-1 py-1 sm:justify-start sm:px-2 sm:py-1.5',
        // Desktop side column: one piece per row, larger, to be read from across a room.
        'lg:px-3 lg:py-3',
        STATE_STYLES[piece.state],
        highlight === 'part' && 'trivia-kit-gain',
        highlight === 'complete' && 'trivia-kit-complete',
      )}
    >
      <span className="sr-only">{kitPieceLabel(category.name, piece)}</span>
      <span
        aria-hidden="true"
        className="relative flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 sm:flex-nowrap sm:gap-2 lg:gap-3"
      >
        {/* Not started: the icon keeps its category colour (waiting, not switched off). */}
        <Icon
          className={cn(
            'size-5 shrink-0 lg:size-7 2xl:size-8',
            piece.state === 'locked' && 'text-[color:var(--cat)]',
          )}
        />
        <span className="flex min-w-0 flex-col sm:items-start lg:gap-0.5">
          {/* Wraps (never truncated): the whole name stays visible. */}
          <span className="hidden text-sm leading-tight font-semibold text-foreground [overflow-wrap:anywhere] sm:block lg:text-base 2xl:text-lg">
            {category.name}
          </span>
          <span className="flex items-center gap-1 text-sm leading-tight font-bold lg:gap-1.5 lg:text-base 2xl:text-lg">
            <Parts piece={piece} />
            {complete ? (
              <>
                <Check className="size-4 shrink-0 sm:hidden" strokeWidth={3} />
                <span className="hidden sm:inline">Complete</span>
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
