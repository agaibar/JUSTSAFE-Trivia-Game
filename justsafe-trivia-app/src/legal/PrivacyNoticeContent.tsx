import { PRIVACY_NOTICE_INTRO, PRIVACY_NOTICE_SECTIONS } from '@/legal/privacyNotice'

// The Privacy Notice's text: shown inside account creation (SignInPanel) and on its own
// page (/privacy). `headingLevel`: below the page's h1 (2), or the dialog's title (3).
// The words live in legal/privacyNotice.ts; this only lays them out.
function PrivacyNoticeContent({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <div className="flex flex-col gap-6">
      <p className="text-lg">{PRIVACY_NOTICE_INTRO}</p>
      {PRIVACY_NOTICE_SECTIONS.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`privacy-${section.id}`}
          className="flex flex-col gap-2 border-t border-border pt-5"
        >
          <Heading id={`privacy-${section.id}`} className="text-xl font-bold">
            {section.heading}
          </Heading>
          {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.bullets && (
            <ul className="list-disc space-y-1.5 pl-6">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}

export default PrivacyNoticeContent
