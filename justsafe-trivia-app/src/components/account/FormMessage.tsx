import { forwardRef } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

type FormMessageProps = { tone: 'error' | 'success'; children: string }

// A message about a whole form ("Email or password is incorrect.", "Changes saved.").
// Errors are alerts; confirmations are polite status messages. Focusable, so a form can
// move focus to its error.
const FormMessage = forwardRef<HTMLParagraphElement, FormMessageProps>(function FormMessage({ tone, children }, ref) {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck
  return (
    <p
      ref={ref}
      tabIndex={-1}
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-xl border-2 px-4 py-3 text-base font-semibold max-sm:px-3 max-sm:py-2 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
        tone === 'error'
          ? 'border-destructive/50 bg-destructive/5 text-destructive'
          : 'border-success-border bg-success-surface text-success',
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  )
})

export default FormMessage
