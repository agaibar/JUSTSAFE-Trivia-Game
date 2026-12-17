import { Fragment, type ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { PRIVACY_NOTICE_INTRO, PRIVACY_NOTICE_NEW_TAB, PRIVACY_NOTICE_SECTIONS } from '@/legal/privacyNotice'

// Email and web addresses in the notice's text (2026-12-17): links. An address at the end
// of a sentence keeps its full stop or bracket outside the link.
const ADDRESS = /(https?:\/\/[^\s)]+[^\s).,;])|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g
const LINK =
  'font-semibold text-ink underline decoration-2 underline-offset-3 [overflow-wrap:anywhere] hover:decoration-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

function withLinks(text: string): ReactNode {
  const parts: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(ADDRESS)) {
    const [address, url] = match
    parts.push(text.slice(last, match.index))
    parts.push(
      url ? (
        // A web page opens in a new tab, so the notice (or account creation) stays open.
        <a key={match.index} href={url} target="_blank" rel="noopener noreferrer" className={LINK}>
          {url}
          <ExternalLink aria-hidden="true" className="ml-1 inline size-4 align-[-2px]" />
          <span className="sr-only"> {PRIVACY_NOTICE_NEW_TAB}</span>
        </a>
      ) : (
        <a key={match.index} href={`mailto:${address}`} className={LINK}>
          {address}
        </a>
      ),
    )
    last = match.index + address.length
  }
  parts.push(text.slice(last))
  return parts.map((part, i) => <Fragment key={i}>{part}</Fragment>)
}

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
          {section.paragraphs?.map((paragraph) => <p key={paragraph}>{withLinks(paragraph)}</p>)}
          {section.bullets && (
            <ul className="list-disc space-y-1.5 pl-6">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{withLinks(bullet)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}

export default PrivacyNoticeContent
