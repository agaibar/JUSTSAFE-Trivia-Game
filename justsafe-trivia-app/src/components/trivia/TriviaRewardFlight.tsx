import { useEffect, useRef } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { EASE, MOTION } from '@/components/trivia/motion'
import { REWARD_FLIGHT_COMPLETE, REWARD_FLIGHT_PART } from '@/components/trivia/triviaText'
import type { Category } from '@/types/question'

// A reward on its way to the Kit: whose Kit (the player who answered), which piece, and
// whether it is a new part or the completed piece.
export type RewardFlightEvent = {
  key: string
  playerId: string
  category: Category
  kind: 'part' | 'complete'
}

type TriviaRewardFlightProps = {
  event: RewardFlightEvent
  // The reward has reached its piece (or there was nowhere to fly): the Kit shows it now.
  onLanded: (key: string) => void
}

// The reward appears in the middle of the screen, then travels to its piece in the Kit
// of the player who answered (found by its data attributes) and lands there; the Kit
// updates when it arrives. Decorative: the learning state already says the reward in
// text and speech. Not rendered with reduced motion (the Kit updates at once).
function TriviaRewardFlight({ event, onLanded }: TriviaRewardFlightProps) {
  const ref = useRef<HTMLDivElement>(null)
  // Calls the latest handler without restarting the flight on re-renders.
  const landed = useRef(onLanded)
  useEffect(() => {
    landed.current = onLanded
  })

  useEffect(() => {
    const element = ref.current
    if (!element) return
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
      const target = document.querySelector<HTMLElement>(
        `[data-kit-piece="full"][data-player-id="${CSS.escape(event.playerId)}"][data-category-id="${CSS.escape(event.category.id)}"]`,
      )
      const from = element.getBoundingClientRect()
      const to = target?.getBoundingClientRect()
      const visible = to && to.bottom > 0 && to.top < window.innerHeight && to.width > 0
      let fly: Animation
      if (to && visible) {
        // 3. It flies to its piece along an arc (up, then down into the Kit), shrinking
        // to the piece's size.
        const dx = to.left + to.width / 2 - (from.left + from.width / 2)
        const dy = to.top + to.height / 2 - (from.top + from.height / 2)
        const scale = Math.max(0.25, Math.min(to.width / from.width, to.height / from.height))
        const lift = Math.min(120, Math.abs(dx) * 0.25 + 40)
        fly = element.animate(
          [
            { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
            {
              opacity: 1,
              transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.3 - lift}px)) scale(${(1 + scale) / 2})`,
              offset: 0.45,
            },
            { opacity: 0.95, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})` },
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
  }, [event.key, event.playerId, event.category.id])

  const Icon = CATEGORY_ICONS[event.category.id] ?? FALLBACK_CATEGORY_ICON
  const complete = event.kind === 'complete'
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed top-[60%] left-1/2 z-40 flex flex-col items-center gap-2 rounded-3xl border-4 border-reward-border bg-reward px-6 py-5 text-foreground opacity-0 shadow-2xl"
    >
      <span className="relative">
        <Icon className="size-14 lg:size-20" />
        {complete && (
          <span className="absolute -right-3 -bottom-2 grid size-8 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground">
            <Check className="size-5" strokeWidth={3} />
          </span>
        )}
      </span>
      <span className="text-lg font-bold whitespace-nowrap lg:text-xl">{event.category.name}</span>
      <span className="text-base font-semibold">{complete ? REWARD_FLIGHT_COMPLETE : REWARD_FLIGHT_PART}</span>
    </div>
  )
}

export default TriviaRewardFlight
