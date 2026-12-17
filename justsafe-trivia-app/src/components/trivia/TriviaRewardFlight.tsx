import { useEffect, useRef } from 'react'
import { Backpack, Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { TriviaKitPartShape } from '@/components/trivia/TriviaKitMap'
import { EASE, MOTION } from '@/components/trivia/motion'
import { KIT_CORE } from '@/components/trivia/kitGeometry'
import {
  REWARD_FLIGHT_COMPLETE,
  REWARD_FLIGHT_KIT,
  REWARD_FLIGHT_KIT_NAME,
  REWARD_FLIGHT_PART,
} from '@/components/trivia/triviaText'

// The Kit's last piece (2026-11-25): it appears and flies quicker, with no pause (ms);
// 2026-11-26: a little slower than that again, so the Kit is seen coming together.
// 2026-12-17: the finale, a moment longer than a part — seen whole, still brisk.
const KIT_APPEAR = 520
const KIT_HOLD = 200
const KIT_FLY = 900
import type { Category } from '@/types/question'

// A reward on its way to the Kit: whose Kit (the player who answered), which piece, and
// whether it is a new part or the completed piece; where it goes in the Kit (the piece's
// position in Kit order, and which of its two parts). 'kit': the final question answered
// right — the Kit's core itself (the case) flies into the centre of the Kit and completes it.
export type RewardFlightEvent = {
  key: string
  playerId: string
  category: Category
  kind: 'part' | 'complete' | 'kit'
  index: number
  part: number
}

type TriviaRewardFlightProps = {
  event: RewardFlightEvent
  // The reward has reached its piece (or there was nowhere to fly): the Kit shows it now.
  onLanded: (key: string) => void
}

// The reward appears in the middle of the screen as the real part of the Kit (its shape
// and its world's art), shines, then travels to its place in the Kit of the player who
// answered (found by its data attributes) and fits in; the Kit updates when it arrives.
// Where the Kit map is not shown (phones), it flies to the piece in the Kit row. Decorative: the learning state already says the reward in
// text and speech. Not rendered with reduced motion (the Kit updates at once).
function TriviaRewardFlight({ event, onLanded }: TriviaRewardFlightProps) {
  const ref = useRef<HTMLDivElement>(null)
  const shapeRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  // Calls the latest handler without restarting the flight on re-renders.
  const landed = useRef(onLanded)
  useEffect(() => {
    landed.current = onLanded
  })

  useEffect(() => {
    const element = ref.current
    const shapeBox = shapeRef.current
    if (!element || !shapeBox) return
    let cancelled = false
    const animations: Animation[] = []
    const run = async () => {
      // 0. Never over the verdict ("Correct!"): if the reward would touch it, it appears
      // just above it (or below, when there is no room above).
      const verdict = document.getElementById('verdict')?.getBoundingClientRect()
      const height = element.offsetHeight
      const gap = 16
      let centre = window.innerHeight * 0.6
      if (verdict && centre - height / 2 < verdict.bottom + gap && centre + height / 2 > verdict.top - gap) {
        const above = verdict.top - gap - height / 2
        centre =
          above >= height / 2 + 8
            ? above
            : Math.min(verdict.bottom + gap + height / 2, window.innerHeight - height / 2 - 8)
      }
      element.style.top = `${centre}px`
      // The Kit's last piece (2026-11-25): quicker, no pause — the celebration follows at once.
      const last = event.kind === 'kit'
      // 1. The reward appears with a small spring.
      const appear = element.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.4)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1.14)', offset: 0.65 },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
        ],
        { duration: last ? KIT_APPEAR : MOTION.rewardAppear, easing: EASE.out, fill: 'forwards' },
      )
      animations.push(appear)
      await appear.finished
      // 2. A moment to see it.
      await new Promise((resolve) => setTimeout(resolve, last ? KIT_HOLD : MOTION.rewardHold))
      if (cancelled) return
      const player = `[data-player-id="${CSS.escape(event.playerId)}"]`
      const owner = `${player}[data-category-id="${CSS.escape(event.category.id)}"]`
      const shown = (rect?: DOMRect) => rect && rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0
      // Its own place in the Kit map (a part, or the core for the complete Kit); else its
      // piece in the Kit row (or, for the Kit, the row's status line).
      const kit = event.kind === 'kit'
      const part = document
        .querySelector(kit ? `[data-kit-core]${player}` : `[data-kit-part="large"]${owner}[data-part="${event.part}"]`)
        ?.getBoundingClientRect()
      const onMap = shown(part)
      const to = onMap
        ? part
        : document.querySelector(kit ? `[data-kit-status]${player}` : `[data-kit-piece="full"]${owner}`)?.getBoundingClientRect()
      const visible = shown(to)
      // On the map, the part itself lands on its place: the card and words fade on the way.
      // The Kit's centre always lands as itself (also on the row's status line).
      const own = onMap || kit
      const from = (own ? shapeBox : element).getBoundingClientRect()
      if (own) {
        const box = element.getBoundingClientRect()
        element.style.transformOrigin = `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px`
        for (const fading of [frameRef.current, element.querySelector('[data-caption]')]) {
          fading?.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], {
            duration: last ? KIT_FLY : MOTION.rewardFly,
            fill: 'forwards',
          })
        }
      }
      let fly: Animation
      if (to && visible) {
        // 3. It flies to its place along an arc (up, then down into the Kit), shrinking
        // to its size there.
        const dx = to.left + to.width / 2 - (from.left + from.width / 2)
        const dy = to.top + to.height / 2 - (from.top + from.height / 2)
        const scale = own
          ? onMap
            ? to.width / from.width
            : Math.max(0.25, to.height / from.height)
          : Math.max(0.25, Math.min(to.width / from.width, to.height / from.height))
        const lift = Math.min(120, Math.abs(dx) * 0.25 + 40)
        fly = element.animate(
          [
            { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
            {
              opacity: 1,
              transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.3 - lift}px)) scale(${(1 + scale) / 2})`,
              offset: 0.45,
            },
            { opacity: own ? 1 : 0.95, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})` },
          ],
          { duration: last ? KIT_FLY : MOTION.rewardFly, easing: EASE.inOut, fill: 'forwards' },
        )
      } else {
        // Nowhere to fly (the Kit is out of view): fade where it is.
        fly = element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.standard, fill: 'forwards' })
      }
      animations.push(fly)
      await fly.finished
      if (cancelled) return
      // 4. It lands: a gold ring opens out over the piece, which then pops (Kit row).
      if (to && visible) {
        const ring = document.createElement('span')
        ring.className = 'trivia-reward-ring'
        ring.setAttribute('aria-hidden', 'true')
        Object.assign(ring.style, {
          left: `${to.left}px`,
          top: `${to.top}px`,
          width: `${to.width}px`,
          height: `${to.height}px`,
        })
        document.body.appendChild(ring)
        setTimeout(() => ring.remove(), MOTION.emphasis + 100)
      }
      landed.current(event.key)
    }
    // A finished animation rejects when cancelled on unmount: nothing to do then.
    run().catch(() => {})
    return () => {
      cancelled = true
      animations.forEach((a) => a.cancel())
    }
  }, [event.key, event.playerId, event.category.id, event.part, event.kind])

  const Icon = CATEGORY_ICONS[event.category.id] ?? FALLBACK_CATEGORY_ICON
  const complete = event.kind === 'complete'
  if (event.kind === 'kit') {
    // The complete Kit, as every reward: on the same gold card, its own piece — the Kit's
    // centre (TriviaKitMap's core: a disc, an ink outline, the case), in gold — then, as the
    // card and words fade, the gold piece flies into the middle of the Kit, whose centre
    // lights up in gold as it lands.
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className="trivia-reward-flight pointer-events-none fixed top-[60%] left-1/2 z-40 flex flex-col items-center gap-2 px-6 py-5 text-foreground opacity-0"
      >
        <div ref={frameRef} className="absolute inset-0 rounded-3xl border-4 border-reward-border bg-reward shadow-2xl" />
        <div ref={shapeRef} className="trivia-reward-shape relative size-24 lg:size-28">
          <svg viewBox={`${-KIT_CORE} ${-KIT_CORE} ${KIT_CORE * 2} ${KIT_CORE * 2}`} className="size-full overflow-visible">
            <circle data-kit-disc="" r={KIT_CORE - 3} style={{ fill: 'var(--reward)' }} stroke="var(--ink)" strokeWidth={2} />
            <Backpack x={-12} y={-12} width={24} height={24} strokeWidth={2} color="var(--ink)" />
          </svg>
        </div>
        <span data-caption className="relative flex flex-col items-center gap-1">
          <span className="flex max-w-[min(20rem,80vw)] flex-wrap items-center justify-center gap-x-2 text-center text-lg font-bold [overflow-wrap:anywhere] lg:text-xl">
            <Backpack className="size-6 shrink-0 lg:size-7" />
            {REWARD_FLIGHT_KIT_NAME}
          </span>
          <span className="max-w-[min(20rem,80vw)] text-center text-base font-semibold">{REWARD_FLIGHT_KIT}</span>
        </span>
      </div>
    )
  }
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="trivia-reward-flight pointer-events-none fixed top-[60%] left-1/2 z-40 flex flex-col items-center gap-2 px-6 py-5 text-foreground opacity-0"
    >
      {/* The card behind the part (fades as the part flies into the Kit map). */}
      <div ref={frameRef} className="absolute inset-0 rounded-3xl border-4 border-reward-border bg-reward shadow-2xl" />
      {/* The real part, in its world's art, with the piece's icon. */}
      <div ref={shapeRef} className="trivia-reward-shape relative w-28 lg:w-36">
        <TriviaKitPartShape categoryId={event.category.id} index={event.index} part={event.part} className="w-full" />
      </div>
      <span data-caption className="relative flex flex-col items-center gap-1">
        <span className="flex max-w-[min(20rem,80vw)] flex-wrap items-center justify-center gap-x-2 text-center text-lg font-bold [overflow-wrap:anywhere] lg:text-xl">
          <Icon className="size-6 shrink-0 lg:size-7" />
          {event.category.name}
          {complete && (
            <span className="grid size-6 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground">
              <Check className="size-4" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className="max-w-[min(20rem,80vw)] text-center text-base font-semibold">{complete ? REWARD_FLIGHT_COMPLETE : REWARD_FLIGHT_PART}</span>
      </span>
    </div>
  )
}

export default TriviaRewardFlight
