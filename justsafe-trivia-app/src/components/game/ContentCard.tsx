import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type ContentCardProps = {
  // Shown on the card's top row (category badge, section label). Without one (Trivia
  // shows the category above the card), there is no top row.
  label: ReactNode
  children: ReactNode
  // The label is only a title (no badge, no button): its row is as high as the text, not
  // 44px (2026-11-20).
  plainLabel?: boolean
}

// Card for text the player reads (question, takeaway).
function ContentCard({ label, children, plainLabel = false }: ContentCardProps) {
  return (
    // The padding follows the window's height (12 to 24px, 2026-11-20); on a short desktop
    // window the top row is as high as what it holds (the category badge).
    // Phones (mobile review, 2026-11-24): a little less padding, so the text has the width.
    <div className="card-game flex flex-col gap-[clamp(0.5rem,1.5svh,1rem)] p-[clamp(0.75rem,2.2svh,1.5rem)] max-lg:relative max-sm:p-[clamp(0.625rem,1.6svh,1rem)]">
      {label && (
        <div
          className={cn(
            // Phones and tablets: a wrapped second row (the position) close under the first.
            'flex flex-wrap items-center gap-3 max-lg:gap-y-1.5',
            !plainLabel && 'min-h-11 h-short:lg:min-h-0',
          )}
        >
          {label}
        </div>
      )}
      {children}
    </div>
  )
}

export default ContentCard
