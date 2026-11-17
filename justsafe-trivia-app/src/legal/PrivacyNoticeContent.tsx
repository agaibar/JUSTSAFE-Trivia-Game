import { FileClock } from 'lucide-react'
import { PRIVACY_NOTICE_VERSION } from '@/account/accountText'
import {
  PRIVACY_NOTICE_DRAFT_TEXT,
  PRIVACY_NOTICE_DRAFT_TITLE,
  PRIVACY_NOTICE_PENDING_LABEL,
  PRIVACY_NOTICE_SECTIONS,
} from '@/legal/privacyNotice'

// The Privacy Notice's text: shown inside account creation (SignInPanel) and on its own
// page (/privacy). `headingLevel`: below the page's h1 (2), or the dialog's title (3).
// The words live in legal/privacyNotice.ts (MVP draft); this only lays them out.
function PrivacyNoticeContent({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <div className="flex flex-col gap-6">
      <div role="note" className="flex items-start gap-3 rounded-2xl border-2 border-reward-border bg-reward-surface p-4">
        <FileClock aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-reward-foreground" />
        <div className="flex flex-col gap-1">
          <p className="font-bold">{PRIVACY_NOTICE_DRAFT_TITLE}</p>
          <p>{PRIVACY_NOTICE_DRAFT_TEXT}</p>
        </div>
      </div>
      {PRIVACY_NOTICE_SECTIONS.map((section) => (
        <section key={section.id} aria-labelledby={`privacy-${section.id}`} className="flex flex-col gap-2">
          <Heading id={`privacy-${section.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-bold">
            {section.heading}
            {section.pending && (
              <span className="rounded-full border-2 border-reward-border bg-reward-surface px-2.5 py-0.5 text-sm font-semibold text-reward-foreground">
                {PRIVACY_NOTICE_PENDING_LABEL}
              </span>
            )}
          </Heading>
          {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.bullets && (
            <ul className="list-disc space-y-1 pl-6">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="text-base text-muted-foreground">Version: {PRIVACY_NOTICE_VERSION}</p>
    </div>
  )
}

export default PrivacyNoticeContent
