import type { CSSProperties } from 'react'
import { Check, CircleCheck } from 'lucide-react'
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
  // The small Kit bar at every size (a question or its learning state, 2026-12-15): the
  // phone's piece (icon, name, parts on one line), never the desktop column's tile.
  compact?: boolean
  // The Kit bar while the large Kit is in the spotlight: this piece receives the part.
  receiving?: boolean
}

// Each state differs by border style, fill, the parts dots and a tick — never by colour
// alone: 0 parts dashed and neutral, a part solid and highlighted (the large piece fills
// up to its parts, see trivia.css), complete gold with a tick.
const STATE_STYLES: Record<TriviaPieceState, string> = {
  locked: 'border-dashed border-input bg-card text-muted-foreground',
  'in-progress': 'border-reward-border bg-reward-surface text-reward-foreground',
  // Complete (2026-12-17): its category's colour on the outline, thicker, over the gold — a
  // won piece reads as that category, never a generic pale gold.
  complete: 'border-3 border-[color:var(--cat)] bg-reward text-foreground shadow-sm',
}

// One Resilience Kit piece. The full piece shows the category icon and the progress as
// text ("0/2", "1/2", or a tick / "Complete"); the mini one is the icon alone, its state
// drawn by its outline and fill. Both have the full accessible name
// ("Climate Justice: 1 of 2 parts"). The data attributes identify the piece on screen,
// so later animations can find where a reward lands.
function TriviaKitPiece({
  category,
  piece,
  playerId,
  variant,
  highlight,
  active = false,
  compact = false,
  receiving = false,
}: TriviaKitPieceProps) {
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
            // A quarter smaller (2026-12-17): the reward is still seen, the icon (Climate
            // Justice's scales) stays whole.
            className="absolute -right-0.5 -bottom-0.5 grid size-2.5 place-items-center rounded-full border border-reward-border bg-reward text-foreground lg:size-3"
          >
            <Check className="size-2 lg:size-2.5" strokeWidth={4} />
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
        // A narrow tile (a laptop's column) gives long names a step smaller (2026-12-15).
        // A container: its name shows only where it fits whole (2026-12-16).
        '@container',
        // Desktop side column (2026-12-17, two by two again): a tile — the icon and its parts
        // on top, the name on one line under them, sized to the tile ("Extreme Weather" never
        // wraps a tile taller than the others).
        // 1024–1279px (2026-12-17): the column's tiles are narrow — a little less side padding,
        // so every name fits whole.
        !compact && 'lg:items-stretch lg:px-2.5 lg:py-2 lg:max-xl:px-1.5 h-short:lg:py-1.5',
        // Floating on the world (the question's Kit bar, 2026-12-16): a soft lift of its own.
        compact && 'shadow-[0_2px_6px_-1px_rgb(43_20_51/0.25)]',
        STATE_STYLES[piece.state],
        highlight === 'part' && 'trivia-kit-gain',
        highlight === 'complete' && 'trivia-kit-complete',
        receiving && 'trivia-kit-receiving',
      )}
    >
      <span className="sr-only">{kitPieceLabel(category.name, piece)}</span>
      {/* Desktop 2×2 (2026-12-17): complete is a small gold seal with a dark tick over the
          tile's top right corner — out of the flow (the four tiles keep one size), never on
          the icon; no word (screen readers hear "complete" in the label above). */}
      {complete && !compact && (
        <span
          aria-hidden="true"
          data-kit-complete-seal=""
          className="absolute -top-1.5 -right-1.5 z-[1] hidden size-5 place-items-center rounded-full border-2 border-ink bg-reward text-foreground shadow-[0_1px_0_var(--ink)] lg:grid"
        >
          <Check className="size-3" strokeWidth={3.5} />
        </span>
      )}
      <span
        aria-hidden="true"
        className={cn(
          'relative flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 sm:flex-nowrap sm:gap-2',
          !compact && 'lg:grid lg:w-full lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-x-2 lg:gap-y-1',
        )}
      >
        {/* The category's own icon, in its colour on a white disc, in every state (2026-12-16):
            the gold of a won piece is the reward; the icon keeps the category's identity. */}
        <span
          className={cn(
            // A soft fill of the category's own colour (2026-12-17): never an empty white disc.
            'relative grid size-7 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--cat)_18%,var(--card))] text-[color:var(--cat)] shadow-[0_0_0_1.5px_var(--cat)]',
            !compact && 'lg:size-8',
            // Complete (2026-12-17): the category's colour stronger — a thicker ring and a
            // bolder icon — so a won piece reads as that category at once, never pale.
            complete && 'shadow-[0_0_0_3px_var(--cat)]',
          )}
        >
          <Icon className={cn('size-4', !compact && 'lg:size-[1.1rem]')} strokeWidth={complete ? 2.75 : 2} />
          {/* Phones (2026-12-17): complete is a small ✓ at the icon's lower right — no word,
              so the four pieces keep one size (screen readers hear "complete"). */}
          {complete && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -bottom-1 grid size-3.5 place-items-center rounded-full border border-reward-border bg-reward text-foreground sm:hidden"
            >
              <Check className="size-2.5" strokeWidth={4} />
            </span>
          )}
        </span>
        <span className={cn('flex min-w-0 flex-col sm:items-start', !compact && 'lg:contents')}>
          {/* Wraps (never truncated): the whole name stays visible. A short screen below
              desktop (a phone held sideways) keeps the phone's compact bar: icon and parts
              (the full label is read by screen readers). */}
          <span
            className={cn(
              // Shown only where the piece is wide enough for a name (a container query, never
              // a word cut in two by a narrow piece: icon and parts then, the whole name read
              // by screen readers). Long words hyphenate rather than overflow.
              // One line where it fits (2026-12-17: "Extreme Weather" never wraps a piece taller
              // than the others): shown only from a width that holds the longest name.
              'hidden min-w-0 truncate text-sm leading-tight font-semibold whitespace-nowrap text-foreground @min-[9.25rem]:block max-lg:[@media(max-height:32rem)]:hidden',
              // The column's row: the name beside the icon, the parts at the row's end. Wraps
              // only with very large text, never out of the row.
              // One line box for every tile (whatever its text size), so the four keep one height.
              !compact &&
                'lg:order-last lg:col-span-2 lg:block lg:min-w-0 lg:truncate lg:text-[clamp(0.75rem,10.5cqi,1.0625rem)] lg:leading-[calc(clamp(0.75rem,10.5cqi,1.0625rem)*1.25)] lg:max-xl:tracking-tight',
              // Complete, desktop 2×2 (2026-12-17): the name a step larger, where the word
              // "Complete" was — sized to the tile, so "Extreme Weather" stays whole.
              // (The line box restated: a text size drops an earlier leading in cn.)
              complete &&
                !compact &&
                'lg:text-[clamp(0.75rem,11cqi,1.125rem)] lg:leading-[calc(clamp(0.75rem,10.5cqi,1.0625rem)*1.25)]',
            )}
          >
            {category.name}
          </span>
          <span
            className={cn(
              'flex items-center gap-1 text-sm leading-tight font-bold',
              !compact && 'lg:gap-1.5 lg:text-base',
              // Phones: a complete piece says it with its ✓ badge only. Desktop 2×2 (2026-12-17):
              // the word only, smaller, beside the icon — the corner seal is its tick.
              complete && 'max-sm:hidden',
              complete && !compact && 'lg:text-[clamp(0.75rem,10.5cqi,0.875rem)] lg:font-semibold',
            )}
          >
            {!complete && <Parts piece={piece} />}
            {/* Complete (2026-12-17): "✓ Complete" in the progress' place — the one mark of
                it (no corner tick), in words, never by the gold alone. */}
            {complete ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                <CircleCheck aria-hidden="true" className={cn('size-4 shrink-0', !compact && 'lg:hidden')} />
                <span className="truncate">{PIECE_COMPLETE_SHORT}</span>
              </span>
            ) : (
              shortPieceProgress(piece)
            )}
          </span>
        </span>
      </span>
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
