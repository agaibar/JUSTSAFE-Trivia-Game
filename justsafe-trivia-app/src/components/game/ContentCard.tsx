import type { ReactNode } from 'react'

type ContentCardProps = {
  // Shown on the left of the card's top row.
  label: ReactNode
  // Shown on the right of the top row: the read-aloud control.
  action?: ReactNode
  children: ReactNode
}

// Card for text the player reads (question, takeaway), with one shared place for
// its read-aloud control. The row wraps rather than squeezing at large text sizes.
function ContentCard({ label, action, children }: ContentCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        {label}
        {/* Stays on the right, also when it wraps below the label. */}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </div>
  )
}

export default ContentCard
