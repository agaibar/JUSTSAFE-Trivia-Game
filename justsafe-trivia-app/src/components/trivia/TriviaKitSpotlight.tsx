import { useEffect, useLayoutEffect, useRef } from 'react'
import TriviaKitMap, { type KitCore } from '@/components/trivia/TriviaKitMap'
import type { KitPieceHighlight } from '@/components/trivia/TriviaKitPiece'
import { EASE, reducedMotion } from '@/components/trivia/motion'
import { KIT_ROW_LABEL, playerKitLabel } from '@/components/trivia/triviaText'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import type { Category, CategoryId } from '@/types/question'

// The spotlight's own moments (ms): it glides in from the side, then (TriviaGame) the part
// flies into it, it holds, and it goes back into the Kit bar.
export const SPOTLIGHT_IN = 850
export const SPOTLIGHT_OUT = 750

type TriviaKitSpotlightProps = {
  // The player who won the part, and their Kit (as it was before the part while it flies).
  playerId: string
  // Multiplayer: whose Kit it is ("Ana's Resilience Kit"); absent: "Your Resilience Kit".
  name?: string
  pieces: { category: Category; piece: TriviaPiece }[]
  // The part has landed: it pops into place (a completed piece also lights up).
  highlight?: { categoryId: CategoryId; kind: KitPieceHighlight }
  core?: KitCore
  // Going: it shrinks back into the question's Kit bar.
  leaving: boolean
  // It has arrived (the part may fly into it now).
  onArrived: () => void
}

// While a question or its learning state is open only the small Kit bar shows (2026-12-15).
// When a part is won (2026-12-16, more of a reward): the bar's pieces step back, as if they
// had gone into it, and the large Kit of the player who won it glides in from the left side
// to the middle of the screen, larger than the bar could ever show it; the reward then flies
// into it (TriviaRewardFlight finds its parts), the part pops into place, and the Kit goes
// back into the bar at the top, which comes back. Decorative and never in the way (no
// pointer events, Next stays usable): the learning state says the reward in text and
// speech. Reduced motion: it fades in and out where it is.
function TriviaKitSpotlight({ playerId, name, pieces, highlight, core, leaving, onArrived }: TriviaKitSpotlightProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const arrived = useRef(onArrived)
  useEffect(() => {
    arrived.current = onArrived
  })

  // In: from beyond the left edge, a little tilted and small, gliding to its place with a
  // slight overshoot.
  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card?.animate) return arrived.current()
    const still = reducedMotion()
    const animation = card.animate(
      still
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: 'translateX(-75vw) rotate(-10deg) scale(0.55)' },
            { opacity: 1, transform: 'translateX(3vw) rotate(1.5deg) scale(1.04)', offset: 0.72 },
            { opacity: 1, transform: 'none' },
          ],
      { duration: still ? 250 : SPOTLIGHT_IN, easing: EASE.out, fill: 'both' },
    )
    animation.finished.then(() => arrived.current()).catch(() => {})
    return () => animation.cancel()
  }, [])

  // Out: back into the Kit bar at the top of the question (it shrinks towards it and fades).
  useEffect(() => {
    const card = cardRef.current
    if (!leaving || !card?.animate) return
    const still = reducedMotion()
    const from = card.getBoundingClientRect()
    const bar = document.querySelector('[data-kit-bar] .trivia-kit-bar-pieces')?.getBoundingClientRect()
    const to = bar && bar.width > 0 ? bar : undefined
    const dx = to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0
    const dy = to ? to.top + to.height / 2 - (from.top + from.height / 2) : -40
    const scale = to ? Math.max(0.12, Math.min(0.4, to.height / from.height)) : 0.8
    const animation = card.animate(
      still
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { opacity: 1, transform: 'none' },
            { opacity: 1, transform: `translate(${dx * 0.35}px, ${dy * 0.25 - 12}px) scale(0.92)`, offset: 0.3 },
            { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          ],
      { duration: still ? 250 : SPOTLIGHT_OUT, easing: EASE.inOut, fill: 'forwards' },
    )
    return () => animation.cancel()
  }, [leaving])

  return (
    <div aria-hidden="true" className="trivia-kit-spotlight pointer-events-none fixed inset-0 z-30 grid place-items-center p-4">
      <div
        ref={cardRef}
        className="trivia-kit-spotlight-card flex w-[min(36rem,90vw,74svh)] flex-col items-center gap-2 rounded-[2rem] border-2 border-reward-border bg-[linear-gradient(165deg,color-mix(in_oklab,var(--reward-surface)_75%,var(--card))_0%,var(--card)_65%)] px-5 pt-4 pb-5 opacity-0 shadow-[0_6px_0_var(--reward-border),0_24px_48px_-16px_rgb(43_20_51/0.55)]"
      >
        <p className="max-w-full text-center text-lg leading-tight font-extrabold [overflow-wrap:anywhere] lg:text-xl">
          {name ? playerKitLabel(name) : KIT_ROW_LABEL}
        </p>
        <TriviaKitMap pieces={pieces} playerId={playerId} highlight={highlight} core={core ?? 'none'} className="aspect-square w-full" />
      </div>
    </div>
  )
}

export default TriviaKitSpotlight
