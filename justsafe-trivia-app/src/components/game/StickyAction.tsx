import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type StickyActionProps = {
  children: ReactNode
  className?: string
}

// A screen's main action (Confirm answer, Next, Confirm category, Start) on phones and
// tablets (mobile review, 2026-11-24): where it is, at the end of the screen — and only
// when that place is below the bottom of the window (a long question, large text) does it
// stay at the window's foot, on a strip of the paper ground, so it is always at hand.
// When everything fits, nothing changes: no strip, no space taken. From 1024px: nothing
// (an ordinary block). While it is stuck, the page keeps its height free at the bottom
// (--sticky-bottom, index.css), so focus never lands under it.
function StickyAction({ children, className }: StickyActionProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const mobile = window.matchMedia('(width < 64rem)')
    let frame = 0
    const update = () => {
      frame = 0
      const root = document.documentElement
      const { bottom, height } = element.getBoundingClientRect()
      // Pinned to the window's foot while the page still has more below it.
      const pinned =
        mobile.matches &&
        Math.round(bottom) >= window.innerHeight - 1 &&
        window.scrollY + window.innerHeight < root.scrollHeight - 1
      setStuck(pinned)
      if (pinned) root.style.setProperty('--sticky-bottom', `${Math.ceil(height)}px`)
      else root.style.removeProperty('--sticky-bottom')
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    mobile.addEventListener('change', schedule)
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined
    observer?.observe(document.body)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      mobile.removeEventListener('change', schedule)
      observer?.disconnect()
      document.documentElement.style.removeProperty('--sticky-bottom')
    }
  }, [])

  return (
    <div
      ref={ref}
      data-stuck={stuck || undefined}
      className={cn(
        'max-lg:sticky max-lg:bottom-0 max-lg:z-10',
        // Stuck: a strip of the paper ground around it (painted by a spread shadow, so it
        // takes no room and nothing moves), a soft shade above, so it never reads as part
        // of the content scrolling under it.
        'max-lg:data-stuck:rounded-lg max-lg:data-stuck:bg-background max-lg:data-stuck:shadow-[0_0_0_0.5rem_var(--background),0_-0.75rem_1rem_-0.25rem_rgb(43_20_51/0.3)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export default StickyAction
