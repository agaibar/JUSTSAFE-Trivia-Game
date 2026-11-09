import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { entryDue, entryShownThisVisit, rememberEntryShown } from '@/account/accountState'
import PrivacyAcknowledgement from '@/components/account/PrivacyAcknowledgement'
import PrivacyNoticeContent from '@/components/info/PrivacyNoticeContent'

describe('the Privacy Notice box at account creation', () => {
  it('is required, never ticked in advance, labelled, with the notice opened inside the app', () => {
    const html = renderToStaticMarkup(<PrivacyAcknowledgement checked={false} onChange={() => {}} onReadNotice={() => {}} />)
    expect(html).toMatch(/<input id="([^"]+)" type="checkbox" required=""/)
    expect(html).not.toContain('checked=""')
    const id = html.match(/<input id="([^"]+)"/)![1]
    expect(html).toContain(`<label for="${id}"`)
    expect(html).toContain('I have read the Privacy Notice and understand how my account data will be used.')
    // A button in the app, never a link to another tab.
    expect(html).toMatch(/<button type="button"[^>]*>.*Read the Privacy Notice<\/button>/)
    expect(html).not.toContain('target="_blank"')
    expect(html).not.toContain('href=')
    // It is not inside the label (it would tick the box).
    expect(html.indexOf('</label>')).toBeLessThan(html.indexOf('Read the Privacy Notice</button>'))
  })

  it('an error marks the box and is read with it', () => {
    const html = renderToStaticMarkup(
      <PrivacyAcknowledgement
        checked={false}
        onChange={() => {}}
        onReadNotice={() => {}}
        error="To create an account, confirm that you have read the Privacy Notice."
      />,
    )
    expect(html).toContain('aria-invalid="true"')
    const [, describedBy] = html.match(/aria-describedby="([^"]+)"/)!
    const errorId = describedBy.split(' ')[1]
    expect(html).toContain(`id="${errorId}"`)
    expect(html).toContain('confirm that you have read the Privacy Notice.')
  })

  it('the notice stays a draft and offers nothing to accept', () => {
    const html = renderToStaticMarkup(<PrivacyNoticeContent headingLevel={3} />)
    expect(html).toContain('Draft — pending review')
    expect(html).toContain('<h3')
    expect(html).not.toContain('<input')
    expect(html).not.toMatch(/accept|consent|I have read/i)
  })
})

describe('the first-access welcome', () => {
  it('is due once per visit, never when opened from an email or join link', () => {
    expect(entryDue({ shownThisVisit: false, openedFromLink: false })).toBe(true)
    expect(entryDue({ shownThisVisit: true, openedFromLink: false })).toBe(false)
    expect(entryDue({ shownThisVisit: false, openedFromLink: true })).toBe(false)
  })

  it('remembers it was shown in this tab', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    }
    expect(entryShownThisVisit(storage)).toBe(false)
    rememberEntryShown(storage)
    expect(entryShownThisVisit(storage)).toBe(true)
  })
})
