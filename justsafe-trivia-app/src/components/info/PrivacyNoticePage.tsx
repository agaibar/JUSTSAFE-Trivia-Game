import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { PRIVACY_NOTICE_TITLE } from '@/account/accountText'
import PrivacyNoticeContent from '@/legal/PrivacyNoticeContent'
import { APP_TEXT } from '@/app/appText'

// The Privacy Notice on its own page (/privacy), for a direct link. Account creation shows
// the same text inside the app instead (SignInPanel), so the form is never left.
function PrivacyNoticePage() {
  useEffect(() => {
    document.title = `${PRIVACY_NOTICE_TITLE} – JUSTSAFE Trivia`
  }, [])
  return (
    <main className="mx-auto flex min-h-svh max-w-prose flex-col gap-6 bg-background p-4 text-foreground sm:p-8">
      <h1 className="display-title text-4xl">{PRIVACY_NOTICE_TITLE}</h1>
      <PrivacyNoticeContent />
      <p>
        <a href="/" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {APP_TEXT.backToApp}
        </a>
      </p>
    </main>
  )
}

export default PrivacyNoticePage
