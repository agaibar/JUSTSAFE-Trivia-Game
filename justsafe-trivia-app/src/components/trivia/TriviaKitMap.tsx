import { useId } from 'react'
import { Backpack, CircleHelp } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import type { KitPieceHighlight } from '@/components/trivia/TriviaKitPiece'
import { KIT_CORE, KIT_TERRITORIES } from '@/components/trivia/kitGeometry'
import { WORLDS } from '@/components/layout/worlds'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import './trivia.css'

// useId's characters are not all valid in url(#…) references.
const safeId = (id: string) => `kit${id.replace(/[^\w-]/g, '')}`

type TriviaKitMapProps = {
  // The four pieces, in Kit order (each takes its quarter of the Kit).
  pieces: { category: Category; piece: TriviaPiece }[]
  playerId: string
  // The category being played now: raised, with a thick outline.
  activeCategoryId?: CategoryId
  // The part a reward just brought in fits into place (a completed piece also lights up).
  highlight?: { categoryId: CategoryId; kind: KitPieceHighlight }
  // The core: 'final' while the final question is still to answer (four pieces), 'complete'
  // once it is answered right (gold), 'none' for four pieces without it (a result). Absent:
  // gold whenever every piece is complete (the celebration's assembled Kit).
  core?: KitCore
  className?: string
}

export type KitCore = 'final' | 'complete' | 'none'

// The Resilience Kit as one object (V5.2): a core and four territories that fit together,
// each in its category's colour and art, split into its two parts. A part not earned yet
// stays visible, dimmed; a complete piece gets its icon lit, a thin gold line inside its whole
// edge and an outline in its colour; the final question answered right lights the core in gold (with the four
// pieces and the final question still to answer, the core waits with a "?"). Decorative:
// the pieces' names and progress are always given as text beside it (or to screen readers).
function TriviaKitMap({ pieces, playerId, activeCategoryId, highlight, core, className }: TriviaKitMapProps) {
  const uid = safeId(useId())
  const allPieces = pieces.length > 0 && pieces.every(({ piece }) => piece.state === 'complete')
  const kitComplete = core ? core === 'complete' : allPieces
  const order = pieces.map((p, k) => ({ ...p, k }))

  const renderTerritory = ({ category, piece, k }: (typeof order)[number]) => {
    const territory = KIT_TERRITORIES[k]
    if (!territory) return null
    const active = category.id === activeCategoryId
    const gained = highlight?.categoryId === category.id ? piece.parts - 1 : -1
    const lift = active ? 5 : 0
    const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
    return (
      <g
        key={category.id}
        className="trivia-kit-territory trivia-cat"
        data-category={category.id}
        data-state={piece.state}
        data-active={active || undefined}
        data-lit={(highlight?.categoryId === category.id && highlight.kind === 'complete') || undefined}
        transform={`translate(${territory.out.x * lift} ${territory.out.y * lift})`}
      >
        {territory.parts.map((part, i) => {
          const earned = i < piece.parts
          const clip = `${uid}-${k}-${i}`
          return (
            <g
              key={i}
              // Where a reward lands (TriviaRewardFlight).
              data-kit-part="large"
              data-player-id={playerId}
              data-category-id={category.id}
              data-part={i}
              data-earned={earned}
              data-gain={i === gained || undefined}
              className="trivia-kit-part"
            >
              <path d={part.d} className="trivia-kit-part-fill" />
              <clipPath id={clip}>
                <path d={part.d} />
              </clipPath>
              <image
                href={WORLDS[category.id]?.wide}
                x={territory.box.x}
                y={territory.box.y}
                width={territory.box.width}
                height={territory.box.height}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${clip})`}
                className="trivia-kit-art"
              />
              {!earned && <path d={part.d} className="trivia-kit-part-dim" />}
              <path d={part.d} className="trivia-kit-part-seam" />
            </g>
          )
        })}
        <path d={territory.d} className="trivia-kit-outline" />
        <g transform={`translate(${territory.icon.x} ${territory.icon.y})`} className="trivia-kit-medal">
          <circle r={15} />
          <Icon x={-9} y={-9} width={18} height={18} strokeWidth={2} />
        </g>
      </g>
    )
  }

  // A complete piece's highlight (2026-11-23; thin since 2026-11-24), over every piece next
  // to it: a gold line inside its whole edge (clipped to the piece, so it follows all its contour, the core's
  // arc included, never spilling onto a neighbour) and its outline in its colour on top.
  // Drawn under the shapes it would otherwise cover, it showed only on the outer edge.
  const renderHighlight = ({ category, piece, k }: (typeof order)[number]) => {
    const territory = KIT_TERRITORIES[k]
    if (!territory || piece.state !== 'complete') return null
    const lift = category.id === activeCategoryId ? 5 : 0
    const clip = `${uid}-${k}-edge`
    return (
      <g
        key={`${category.id}-highlight`}
        className="trivia-kit-highlight trivia-cat"
        data-category={category.id}
        data-active={category.id === activeCategoryId || undefined}
        data-lit={(highlight?.categoryId === category.id && highlight.kind === 'complete') || undefined}
        transform={`translate(${territory.out.x * lift} ${territory.out.y * lift})`}
      >
        <clipPath id={clip}>
          <path d={territory.d} />
        </clipPath>
        <path d={territory.d} clipPath={`url(#${clip})`} className="trivia-kit-halo" />
        <path d={territory.d} className="trivia-kit-edge" />
      </g>
    )
  }
  // The active piece is drawn last, so its raised outline is never covered (neither by the
  // others nor by their highlights).
  const active = order.filter(({ category }) => category.id === activeCategoryId)
  const rest = order.filter(({ category }) => category.id !== activeCategoryId)

  return (
    <svg
      aria-hidden="true"
      viewBox="-106 -106 212 212"
      // Its display comes from the caller (e.g. hidden on phones).
      className={cn('trivia-kitmap', className)}
      data-complete={kitComplete || undefined}
      data-final={core === 'final' || undefined}
    >
      {rest.map(renderTerritory)}
      {rest.map(renderHighlight)}
      {active.map(renderTerritory)}
      {active.map(renderHighlight)}
      <g className="trivia-kit-core" data-kit-core="" data-player-id={playerId}>
        <circle r={KIT_CORE - 3} />
        {core === 'final' ? (
          <CircleHelp x={-12} y={-12} width={24} height={24} strokeWidth={2} />
        ) : (
          <Backpack x={-12} y={-12} width={24} height={24} strokeWidth={2} />
        )}
      </g>
    </svg>
  )
}

// One part of a piece on its own, in its category's art: what a reward shows before it
// flies into the Kit. Its box is the part's own, so it lands exactly on it.
export function TriviaKitPartShape({ categoryId, index, part, className }: { categoryId: CategoryId; index: number; part: number; className?: string }) {
  const uid = safeId(useId())
  const territory = KIT_TERRITORIES[index]
  const shape = territory?.parts[part]
  if (!territory || !shape) return null
  const { x, y, width, height } = shape.box
  return (
    <svg
      aria-hidden="true"
      viewBox={`${x} ${y} ${width} ${height}`}
      overflow="visible"
      className={cn('trivia-kitmap trivia-cat block', className)}
      data-category={categoryId}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <clipPath id={uid}>
        <path d={shape.d} />
      </clipPath>
      <g className="trivia-kit-part" data-earned="true">
        <path d={shape.d} className="trivia-kit-part-fill" />
        <image
          href={WORLDS[categoryId]?.wide}
          x={territory.box.x}
          y={territory.box.y}
          width={territory.box.width}
          height={territory.box.height}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${uid})`}
          className="trivia-kit-art"
        />
        <path d={shape.d} className="trivia-kit-part-seam" />
        <path d={shape.d} className="trivia-kit-outline" />
      </g>
    </svg>
  )
}

export default TriviaKitMap
