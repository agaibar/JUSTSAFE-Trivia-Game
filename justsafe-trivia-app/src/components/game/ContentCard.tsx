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
    <div className="card-game flex flex-col gap-[clamp(0.5rem,1.5svh,1rem)] p-[clamp(1rem,2.2svh,1.5rem)]">
      {label && <div className="flex min-h-11 flex-wrap items-center gap-3">{label}</div>}
      {children}
    </div>
  )
}

export default ContentCard
