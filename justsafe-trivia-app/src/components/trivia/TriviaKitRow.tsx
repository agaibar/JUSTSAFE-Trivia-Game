import { useEffect, useRef } from 'react'
import { Backpack, CircleHelp } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import TriviaKitMap, { type KitCore } from '@/components/trivia/TriviaKitMap'
import TriviaKitPiece, { type KitPieceHighlight } from '@/components/trivia/TriviaKitPiece'
import {
  FINAL_PENDING_STATUS,
  KIT_COMPLETE_STATUS,
  KIT_ROW_LABEL,
  playerKitLabel,
} from '@/components/trivia/triviaText'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'

type TriviaKitRowProps = {
  // The player whose Kit this is (one player, or the active player on One device).
  playerId: string
  pieces: { category: Category; piece: TriviaPiece }[]
  // The piece the last answer improved (only while its learning state is shown).
  highlight?: { categoryId: CategoryId; kind: KitPieceHighlight }
  // One device: whose Kit this is, shown above the pieces. Several devices: `others` on
  // every device but its player's, which then shows "Ana's Resilience Kit".
  owner?: { name: string; number: number; others?: boolean }
  // The category being played now (after the roll): marked in the Kit.
  activeCategoryId?: CategoryId
  // Desktop, before the roll and on its result: the die screen beside the Kit.
  besideDie?: boolean
  // The four pieces: the final question still to answer, or answered right (complete).
  core?: Exclude<KitCore, 'none'>
}

// The Resilience Kit of the player who is playing, always visible during a Trivia game:
// four pieces, sticky at the top of the game area so progress can be checked at any
// moment (also while scrolling the learning state). Narrow screens show icon + progress;
// the name appears from 640px. Every piece has a full accessible name. Desktop: the Kit
// itself (V5.2) above the pieces, which then name each part of it.
function TriviaKitRow({ playerId, pieces, highlight, owner, activeCategoryId, besideDie = false, core }: TriviaKitRowProps) {
  const ref = useRef<HTMLElement>(null)

  // Tells the page how tall the sticky bar is (scroll-padding-top in index.css), so
  // focused or scrolled-to content never ends up under it. From 1024px the Kit is a side
  // column, not a bar over the content: no padding.
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const root = document.documentElement
    const side = window.matchMedia('(min-width: 64rem)')
    const update = () => root.style.setProperty('--sticky-top', side.matches ? '0px' : `${element.offsetHeight}px`)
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
      className={cn(
        'trivia-kit-row',
        // Phones and tablets: a full-width bar stuck to the top of the screen.
        // Opaque, never blurred: the category world behind it stays crisp (V5.2).
        'sticky top-0 z-10 -mx-4 border-b border-border bg-background px-4 py-1 sm:-mx-6 sm:px-6 sm:py-2',
        // Desktop: a card in the left column, stuck while the game column scrolls.
        'lg:top-6 lg:mx-0 lg:self-start lg:rounded-2xl lg:border-2 lg:bg-card lg:p-4 xl:p-5',
        // Beside the die: centred in the height, as the die and its panel, so the two
        // columns read as one composition.
        besideDie && 'lg:self-center',
      )}
    >
      {owner ? (
        // One device: the Kit of the player whose turn it is. Their name is in the turn
        // tracker just above, so it is not repeated: "Your Resilience Kit", with their
        // number (it stays visible when the bar sticks to the top of a phone screen).
        <h2
          id="kit-row-title"
          className="mb-1 flex items-center gap-1.5 text-xs font-semibold sm:mb-1.5 sm:text-sm lg:mb-3 lg:text-lg"
        >
          <PlayerBadge number={owner.number} active className="size-5 border text-xs lg:size-7 lg:border-2 lg:text-sm" />
          {/* Phones: "Your Resilience Kit" (the bar sticks to the top: the number keeps
              the context). Desktop: "Ana · Your Resilience Kit", the large Kit of the one
              player highlighted in the tracker. Screen readers: "Ana's Resilience Kit". */}
          <span className="sr-only">{playerKitLabel(owner.name)}</span>
          {owner.others ? (
            <span aria-hidden="true" className="min-w-0 [overflow-wrap:anywhere]">
              {playerKitLabel(owner.name)}
            </span>
          ) : (
            <span aria-hidden="true" className="min-w-0">
              <span className="hidden font-bold [overflow-wrap:anywhere] lg:inline">{owner.name} · </span>
              {KIT_ROW_LABEL}
            </span>
          )}
        </h2>
      ) : (
        // One player: implied on a phone; a visible title in the desktop side column.
        <h2 id="kit-row-title" className="sr-only lg:not-sr-only lg:mb-3 lg:block lg:text-lg lg:font-semibold">
          {KIT_ROW_LABEL}
        </h2>
      )}
      {/* Desktop: the Kit as one object; decorative, the pieces below say the same. A new
          one per player: when the turn passes, the new player's Kit arrives. */}
      <TriviaKitMap
        key={`map-${playerId}`}
        pieces={pieces}
        playerId={playerId}
        activeCategoryId={activeCategoryId}
        highlight={highlight}
        core={core ?? 'none'}
        // Its size follows the screen's height (what the four pieces leave of it), so the
        // Kit matches the die and its panel beside it and still fits a short laptop screen.
        className="trivia-kit-swap mx-auto mb-4 hidden w-full max-w-[min(16rem,46svh_-_8rem)] lg:block xl:mb-5 xl:max-w-[min(18rem,50svh_-_9rem)]"
      />
      {/* A new list per player: when the turn passes, the new player's Kit arrives. */}
      <ul key={playerId} className="trivia-kit-swap grid grid-cols-4 gap-1.5 sm:gap-2 lg:grid-cols-1 lg:gap-2">
        {pieces.map(({ category, piece }) => (
          <TriviaKitPiece
            key={category.id}
            variant="full"
            category={category}
            piece={piece}
            playerId={playerId}
            highlight={highlight?.categoryId === category.id ? highlight.kind : undefined}
            active={category.id === activeCategoryId}
          />
        ))}
      </ul>
      {/* The four pieces: the final question to answer, then the complete Kit — in words,
          on every screen (the Kit's core says it in gold from 1024px only). */}
      {core && (
        <p
          key={core}
          data-kit-status=""
          data-player-id={playerId}
          className={cn(
            'trivia-kit-status mt-1.5 flex items-center justify-center gap-1.5 rounded-full border-2 px-2 py-0.5 text-sm font-bold sm:mt-2 lg:mt-3 lg:text-base',
            core === 'complete' ? 'border-reward-border bg-reward text-foreground' : 'border-reward-border bg-card text-reward-foreground',
          )}
        >
          {core === 'complete' ? (
            <Backpack aria-hidden="true" className="size-4 shrink-0 lg:size-5" />
          ) : (
            <CircleHelp aria-hidden="true" className="size-4 shrink-0 lg:size-5" />
          )}
          {core === 'complete' ? KIT_COMPLETE_STATUS : FINAL_PENDING_STATUS}
        </p>
      )}
    </section>
  )
}

export default TriviaKitRow
