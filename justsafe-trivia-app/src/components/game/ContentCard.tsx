import type { ReactNode } from 'react'

type ContentCardProps = {
  // Shown on the left of the card's top row.
  label: ReactNode
  children: ReactNode
}

// Card for text the player reads (question, takeaway). The right side of the
// top row is kept free for a future read-aloud control, in one shared place.
function ContentCard({ label, children }: ContentCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex min-h-11 items-center justify-between gap-3">{label}</div>
      {children}
    </div>
  )
}

export default ContentCard
