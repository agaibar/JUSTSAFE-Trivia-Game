import { useEffect, type MouseEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { PRIVACY_NOTICE_TITLE } from '@/account/accountText'
import { buttonVariants } from '@/components/ui/button'
import PrivacyNoticeContent from '@/legal/PrivacyNoticeContent'
import { APP_TEXT, COMMON_TEXT } from '@/app/appText'
import { cn } from '@/lib/utils'

// Back: to the page of the app it was opened from, else to the app's start.
function goBack(event: MouseEvent<HTMLAnchorElement>) {
  try {
    if (document.referrer && new URL(document.referrer).origin === window.location.origin) {
      event.preventDefault()
      window.history.back()
    }
  } catch {
    // An unreadable referrer: the link's own address (the app's start) is used.
  }
}

// The Privacy Notice on its own page (/privacy), for a direct link. In the app it opens
// as a panel (PrivacyPanel; account creation shows it within its form). The top bar is
// the panels' own: Back on the left, the title beside it, always in view while the
// notice scrolls.
function PrivacyNoticePage() {
  useEffect(() => {
    document.title = `${PRIVACY_NOTICE_TITLE} – JUSTSAFE Trivia`
  }, [])
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-prose items-center gap-3 px-4 sm:px-8">
          <a
            href="/"
            onClick={goBack}
            aria-label={APP_TEXT.backToApp}
            className={cn(buttonVariants({ variant: 'outline' }), 'h-12 gap-2 px-3 text-[1rem] font-semibold')}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
            {COMMON_TEXT.back}
          </a>
          <p className="min-w-0 text-[1.25rem] leading-tight font-bold">{PRIVACY_NOTICE_TITLE}</p>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-prose flex-col gap-6 p-4 sm:p-8">
        <h1 className="display-title text-4xl">{PRIVACY_NOTICE_TITLE}</h1>
        <PrivacyNoticeContent />
        <p>
          <a href="/" onClick={goBack} className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {APP_TEXT.backToApp}
          </a>
        </p>
      </main>
    </div>
  )
}

export default PrivacyNoticePage
