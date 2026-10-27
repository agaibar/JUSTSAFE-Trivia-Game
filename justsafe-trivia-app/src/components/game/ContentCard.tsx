import type { ReactNode } from 'react'

type ContentCardProps = {
  // Shown on the card's top row (category badge, section label). Without one (Trivia
  // shows the category above the card), there is no top row.
  label: ReactNode
  children: ReactNode
}

// Card for text the player reads (question, takeaway).
function ContentCard({ label, children }: ContentCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      {label && <div className="flex min-h-11 flex-wrap items-center gap-3">{label}</div>}
      {children}
    </div>
  )
}

export default ContentCard
