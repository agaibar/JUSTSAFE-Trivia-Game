import { FileClock } from 'lucide-react'
import { PRIVACY_NOTICE_VERSION } from '@/account/accountText'

// The Privacy Notice's text: shown inside account creation (SignInPanel) and on its own
// page (/privacy). `headingLevel`: below the page's h1 (2), or the dialog's title (3).
//
// PLACEHOLDER: the definitive text — controller, data collected and why, legal basis,
// retention, who can access it, transfers, rights and contact — comes from the data
// protection review (BACKLOG: GDPR). Nothing legal is written here before that; only what
// the notice will contain and that it is a draft. Replace this content then, and change
// PRIVACY_NOTICE_VERSION in accountText.ts and in backend/accounts/services.py.
function PrivacyNoticeContent({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <div className="flex flex-col gap-6">
      <div role="note" className="flex items-start gap-3 rounded-2xl border-2 border-reward-border bg-reward-surface p-4">
        <FileClock aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-reward-foreground" />
        <div className="flex flex-col gap-1">
          <p className="font-bold">Draft — pending review</p>
          <p>
            The definitive Privacy Notice of JUSTSAFE Trivia is being prepared with the project&apos;s data
            protection review. It will replace this page before accounts are used outside testing.
          </p>
        </div>
      </div>
      <section className="flex flex-col gap-2">
        <Heading className="text-xl font-bold">What this notice will explain</Heading>
        <ul className="list-disc space-y-1 pl-6">
          <li>Who is responsible for the data of JUSTSAFE Trivia accounts, and how to contact them.</li>
          <li>Which data an account holds, and why.</li>
          <li>How long it is kept, and who can access it.</li>
          <li>Your rights, and how to exercise them.</li>
        </ul>
      </section>
      <p className="text-base text-muted-foreground">Version: {PRIVACY_NOTICE_VERSION}</p>
    </div>
  )
}

export default PrivacyNoticeContent
