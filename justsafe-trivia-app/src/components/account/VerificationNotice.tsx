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

  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border-2 border-learning-border bg-learning-surface p-4">
      <p className="flex items-start gap-2 font-semibold text-learning">
        <MailWarning aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        {EMAIL_NOT_VERIFIED}
      </p>
      <Button variant="outline" size="touch" disabled={busy} onClick={() => void resend()}>
        {RESEND_VERIFICATION}
      </Button>
      <p role="status" className="text-base">
        {result}
      </p>
    </div>
  )
}

export default VerificationNotice
