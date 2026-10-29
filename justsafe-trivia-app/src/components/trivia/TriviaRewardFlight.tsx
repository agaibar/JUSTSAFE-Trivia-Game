import { useEffect, useRef } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { TriviaKitPartShape } from '@/components/trivia/TriviaKitMap'
import { EASE, MOTION } from '@/components/trivia/motion'
import { REWARD_FLIGHT_COMPLETE, REWARD_FLIGHT_PART } from '@/components/trivia/triviaText'
import type { Category } from '@/types/question'

// A reward on its way to the Kit: whose Kit (the player who answered), which piece, and
// whether it is a new part or the completed piece; where it goes in the Kit (the piece's
// position in Kit order, and which of its two parts).
export type RewardFlightEvent = {
  key: string
  playerId: string
  category: Category
  kind: 'part' | 'complete'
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
      // 1. The reward appears with a small spring.
      const appear = element.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.4)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1.14)', offset: 0.65 },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
        ],
        { duration: MOTION.rewardAppear, easing: EASE.out, fill: 'forwards' },
      )
      animations.push(appear)
      await appear.finished
      // 2. A moment to see it.
      await new Promise((resolve) => setTimeout(resolve, MOTION.rewardHold))
      if (cancelled) return
      const owner = `[data-player-id="${CSS.escape(event.playerId)}"][data-category-id="${CSS.escape(event.category.id)}"]`
      const shown = (rect?: DOMRect) => rect && rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0
      // Its own place in the Kit map; else its piece in the Kit row.
      const part = document.querySelector(`[data-kit-part="large"]${owner}[data-part="${event.part}"]`)?.getBoundingClientRect()
      const onMap = shown(part)
      const to = onMap ? part : document.querySelector(`[data-kit-piece="full"]${owner}`)?.getBoundingClientRect()
      const visible = shown(to)
      // On the map, the part itself lands on its place: the card and words fade on the way.
      const from = (onMap ? shapeBox : element).getBoundingClientRect()
      if (onMap) {
        const box = element.getBoundingClientRect()
        element.style.transformOrigin = `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px`
        for (const fading of [frameRef.current, element.querySelector('[data-caption]')]) {
          fading?.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], {
            duration: MOTION.rewardFly,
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
        const scale = onMap
          ? to.width / from.width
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
            { opacity: onMap ? 1 : 0.95, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})` },
          ],
          { duration: MOTION.rewardFly, easing: EASE.inOut, fill: 'forwards' },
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
  }, [event.key, event.playerId, event.category.id, event.part])

  const Icon = CATEGORY_ICONS[event.category.id] ?? FALLBACK_CATEGORY_ICON
  const complete = event.kind === 'complete'
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed top-[60%] left-1/2 z-40 flex flex-col items-center gap-2 px-6 py-5 text-foreground opacity-0"
    >
      {/* The card behind the part (fades as the part flies into the Kit map). */}
      <div ref={frameRef} className="absolute inset-0 rounded-3xl border-4 border-reward-border bg-reward shadow-2xl" />
      {/* The real part, in its world's art, with the piece's icon. */}
      <div ref={shapeRef} className="trivia-reward-shape relative w-28 lg:w-36">
        <TriviaKitPartShape categoryId={event.category.id} index={event.index} part={event.part} className="w-full" />
      </div>
      <span data-caption className="relative flex flex-col items-center gap-1">
        <span className="flex items-center gap-2 text-lg font-bold whitespace-nowrap lg:text-xl">
          <Icon className="size-6 shrink-0 lg:size-7" />
          {event.category.name}
          {complete && (
            <span className="grid size-6 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground">
              <Check className="size-4" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className="text-base font-semibold">{complete ? REWARD_FLIGHT_COMPLETE : REWARD_FLIGHT_PART}</span>
      </span>
    </div>
  )
}

export default TriviaRewardFlight
