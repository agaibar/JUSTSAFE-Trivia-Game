import { useLayoutEffect, useRef } from 'react'
import { EASE, MOTION, reducedMotion } from '@/components/trivia/motion'

type Position = { x: number; y: number }

// When a list is shown in a new order (One device: the turn passes, the next player takes
// the first place), each item glides from where it was to where it is now, so the move is
// seen instead of the list jumping (2026-11-24). Items are the container's descendants
// with data-reorder-key; one that was not visible before (or hidden now, as the player
// shown on the Kit) simply fades in or is skipped. Positions are measured against the
// container, so a scrolled page never moves anything. Only transforms and opacity, short
// (MOTION.standard); none with reduced motion, nor where the Web Animations API is absent.
export function useReorderAnimation<T extends HTMLElement>(order: string) {
  const ref = useRef<T>(null)
  const last = useRef<{ order: string; positions: Map<string, Position> } | null>(null)

  // After every render: measure, and animate only when the order has changed.
  useLayoutEffect(() => {
    const container = ref.current
    if (!container) return
    const origin = container.getBoundingClientRect()
    const positions = new Map<string, Position>()
    for (const item of container.querySelectorAll<HTMLElement>('[data-reorder-key]')) {
      const rect = item.getBoundingClientRect()
      // Not seen: not laid out, or for screen readers only (sr-only clips it away).
      if (rect.width < 2 || rect.height < 2 || getComputedStyle(item).clipPath !== 'none') continue
      positions.set(item.dataset.reorderKey!, { x: rect.left - origin.left, y: rect.top - origin.top })
    }
    const previous = last.current
    last.current = { order, positions }
    if (!previous || previous.order === order || reducedMotion()) return
    for (const item of container.querySelectorAll<HTMLElement>('[data-reorder-key]')) {
      const now = positions.get(item.dataset.reorderKey!)
      if (!now || typeof item.animate !== 'function') continue
      const before = previous.positions.get(item.dataset.reorderKey!)
      const timing = { duration: MOTION.standard, easing: EASE.inOut }
      if (!before) {
        item.animate([{ opacity: 0, transform: 'translateX(0.75rem)' }, { opacity: 1, transform: 'none' }], timing)
        continue
      }
      const dx = before.x - now.x
      const dy = before.y - now.y
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      item.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], timing)
    }
  })

  return ref
}
