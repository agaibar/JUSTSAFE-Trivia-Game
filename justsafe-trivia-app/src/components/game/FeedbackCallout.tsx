import type { ReactNode } from 'react'
import { CircleCheck, Lightbulb, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type FeedbackVariant = 'correct' | 'learning'

// A wrong answer is a learning moment: amber and a lightbulb, never red or a cross.
const VARIANTS: Record<FeedbackVariant, { icon: LucideIcon; className: string }> = {
  correct: {
    icon: CircleCheck,
    className: 'border-success-border bg-success-surface text-success shadow-[0_3px_0_var(--success-border)]',
  },
  learning: {
    icon: Lightbulb,
    className: 'border-learning-border bg-learning-surface text-learning shadow-[0_3px_0_var(--learning-border)]',
  },
}

type FeedbackCalloutProps = {
  variant: FeedbackVariant
  // In the learning state's two columns (its container from 48rem): less padding above
  // and below (2026-11-20).
  compact?: boolean
  children: ReactNode
}

function FeedbackCallout({ variant, compact = false, children }: FeedbackCalloutProps) {
  const { icon: Icon, className } = VARIANTS[variant]
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border-2 border-l-8 p-4 max-sm:items-center max-sm:gap-2.5 max-sm:px-3 max-sm:py-2', compact && '@3xl:py-3 h-short:@3xl:py-2', className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-8 shrink-0 max-sm:mt-0 max-sm:size-7" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
    </div>
  )
}

export default FeedbackCallout
