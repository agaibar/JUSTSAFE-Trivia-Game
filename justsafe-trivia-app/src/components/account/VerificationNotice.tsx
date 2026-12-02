import { useState } from 'react'
import { MailWarning } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import {
  ACCOUNTS_UNAVAILABLE,
  EMAIL_NOT_VERIFIED,
  formErrors,
  RESEND_VERIFICATION,
  VERIFICATION_SENT,
} from '@/account/accountText'
import { Button } from '@/components/ui/button'

// Profile: the email is not verified yet. Nothing is blocked (MVP policy); the notice says
// so and offers to send the link again.
function VerificationNotice() {
  const { resendVerification } = useAccount()
  const [result, setResult] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const resend = async () => {
    setBusy(true)
    try {
      await resendVerification()
      setResult(VERIFICATION_SENT)
    } catch (error) {
      setResult(formErrors(error).form ?? ACCOUNTS_UNAVAILABLE)
    } finally {
      setBusy(false)
    }
  }

  // Compact (2026-12-02): two short lines under "Signed in as …" (beside the avatar on
  // desktop), no card, so it barely adds height and Recent games stays high. The action is
  // a text link: its box (and focus outline) hugs the text, while an invisible extension
  // (::after) keeps its tap area 44px tall without pushing the lines around it.
  return (
    <div className="flex flex-col items-start text-sm">
      <p className="flex items-start gap-1.5 font-semibold text-learning">
        <MailWarning aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {EMAIL_NOT_VERIFIED}
      </p>
      <Button
        variant="link"
        disabled={busy}
        onClick={() => void resend()}
        className="relative mt-1 h-auto max-w-full rounded-sm px-0 py-0 text-left text-sm font-semibold whitespace-normal text-foreground underline underline-offset-2 after:absolute after:inset-x-0 after:-inset-y-3 after:content-[''] hover:decoration-2"
      >
        {RESEND_VERIFICATION}
      </Button>
      {/* Always present (a live region must exist before it speaks); empty, it takes no room. */}
      <p role="status" className="font-semibold not-empty:mt-1.5">
        {result}
      </p>
    </div>
  )
}

export default VerificationNotice
