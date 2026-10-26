import { useEffect, useRef } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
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

// Timing (ms): the reward appears in the centre, stays a moment, then flies to its piece.
const APPEAR = 450
const HOLD = 450
const FLY = 650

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
      const appear = element.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.4)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1.12)', offset: 0.7 },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
        ],
        { duration: APPEAR, easing: 'ease-out', fill: 'forwards' },
      )
      animations.push(appear)
      await appear.finished
      await new Promise((resolve) => setTimeout(resolve, HOLD))
      if (cancelled) return
      const target = document.querySelector<HTMLElement>(
        `[data-kit-piece="full"][data-player-id="${CSS.escape(event.playerId)}"][data-category-id="${CSS.escape(event.category.id)}"]`,
      )
      const from = element.getBoundingClientRect()
      const to = target?.getBoundingClientRect()
      const visible = to && to.bottom > 0 && to.top < window.innerHeight && to.width > 0
      const fly = visible
        ? element.animate(
            [
              { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
              {
                opacity: 0.9,
                transform: `translate(calc(-50% + ${to.left + to.width / 2 - (from.left + from.width / 2)}px), calc(-50% + ${
                  to.top + to.height / 2 - (from.top + from.height / 2)
                }px)) scale(${Math.max(0.25, Math.min(to.width / from.width, to.height / from.height))})`,
              },
            ],
            { duration: FLY, easing: 'cubic-bezier(0.5, 0, 0.3, 1)', fill: 'forwards' },
          )
        : // Nowhere to fly (the Kit is out of view): fade where it is.
          element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' })
      animations.push(fly)
      await fly.finished
      if (!cancelled) landed.current(event.key)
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
      className="pointer-events-none fixed top-1/2 left-1/2 z-40 flex flex-col items-center gap-2 rounded-3xl border-4 border-reward-border bg-reward px-6 py-5 text-foreground opacity-0 shadow-2xl"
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
