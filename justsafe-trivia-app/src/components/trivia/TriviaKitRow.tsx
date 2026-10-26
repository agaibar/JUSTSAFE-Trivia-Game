import { useEffect, useRef } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { KIT_ROW_LABEL, kitPieceLabel, shortPieceProgress } from '@/components/trivia/triviaText'
import type { TriviaPiece, TriviaPieceState } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import './trivia.css'

type TriviaKitRowProps = {
  pieces: { category: Category; piece: TriviaPiece }[]
  // The piece the last answer improved: a short pop for a new part, a bigger one with a
  // golden glow for a completed piece (only while its learning state is shown).
  highlight?: { categoryId: CategoryId; kind: 'part' | 'complete' }
}

// Each state differs by border style, fill, the parts dots and a tick — never by colour
// alone: 0 parts dashed and neutral, a part solid and highlighted, complete gold with a tick.
const STATE_STYLES: Record<TriviaPieceState, string> = {
  locked: 'border-dashed border-input bg-card text-muted-foreground',
  'in-progress': 'border-reward-border bg-reward-surface text-reward-foreground',
  complete: 'border-reward-border bg-reward text-foreground shadow-sm',
}

// The Resilience Kit, always visible during a Trivia game: four compact pieces, sticky at
// the top of the game area so progress can be checked at any moment (also while
// scrolling the learning state). Narrow screens show icon + progress; the name appears
// from 640px. Every piece has a full accessible name ("Climate Justice: 1 of 2 parts").
function TriviaKitRow({ pieces, highlight }: TriviaKitRowProps) {
  const ref = useRef<HTMLElement>(null)

  // Tells the page how tall the sticky row is (scroll-padding-top in index.css), so
  // focused or scrolled-to content never ends up under it.
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const root = document.documentElement
    const update = () => root.style.setProperty('--sticky-top', `${element.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--sticky-top')
    }
  }, [])

  return (
    <section
      ref={ref}
      aria-labelledby="kit-row-title"
      className="sticky top-0 z-10 -mx-4 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-sm sm:-mx-6 sm:px-6"
    >
      <h2 id="kit-row-title" className="sr-only">
        {KIT_ROW_LABEL}
      </h2>
      <ul className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {pieces.map(({ category, piece }) => {
          const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
          const complete = piece.state === 'complete'
          const pop = highlight?.categoryId === category.id ? highlight.kind : undefined
          return (
            <li
              key={category.id}
              className={cn(
                'relative flex min-w-0 items-center justify-center rounded-xl border-2 px-1 py-1.5 sm:justify-start sm:px-2',
                STATE_STYLES[piece.state],
                pop === 'part' && 'trivia-kit-gain',
                pop === 'complete' && 'trivia-kit-complete',
              )}
            >
              <span className="sr-only">{kitPieceLabel(category.name, piece)}</span>
              <span aria-hidden="true" className="flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 sm:flex-nowrap sm:gap-2">
                <Icon className="size-5 shrink-0" />
                <span className="flex min-w-0 flex-col sm:items-start">
                  {/* Wraps (never truncated): the whole name stays visible. */}
                  <span className="hidden text-sm leading-tight font-semibold text-foreground [overflow-wrap:anywhere] sm:block">
                    {category.name}
                  </span>
                  <span className="flex items-center gap-1 text-sm leading-tight font-bold">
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
        })}
      </ul>
    </section>
  )
}

// One dot per part, filled when earned (from 640px; the text says the same).
function Parts({ piece }: { piece: TriviaPiece }) {
  return (
    <span className="hidden items-center gap-0.5 sm:flex">
      {Array.from({ length: piece.partsPerPiece }, (_, i) => (
        <span
          key={i}
          className={cn('size-2 rounded-full border border-current', i < piece.parts && 'bg-current')}
        />
      ))}
    </span>
  )
}

export default TriviaKitRow
