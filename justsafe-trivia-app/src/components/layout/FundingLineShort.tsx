import { FUNDING_LINE_SHORT_PARTS } from '@/legal/euFunding'
import { cn } from '@/lib/utils'

// The grant at its shortest, beside the EU emblem (Home and the Welcome screen, below
// 1024px). On phones its two parts stack ("Horizon Europe" over "GA 101215174"), so the
// emblem keeps its legible height and the whole statement stays beside it.
function FundingLineShort({ className }: { className?: string }) {
  const [programme, grant] = FUNDING_LINE_SHORT_PARTS
  return (
    <p className={cn('text-sm leading-tight lg:hidden', className)}>
      {programme}
      <span aria-hidden="true" className="max-sm:hidden">
        {' · '}
      </span>
      <span className="max-sm:block">
        <span className="sr-only sm:hidden"> </span>
        {grant}
      </span>
    </p>
  )
}

export default FundingLineShort
