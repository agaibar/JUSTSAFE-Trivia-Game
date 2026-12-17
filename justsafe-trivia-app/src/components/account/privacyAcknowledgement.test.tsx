import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { entryDue, entryShownThisVisit, rememberEntryShown } from '@/account/accountState'
import { registrationErrors } from '@/account/accountText'
import {
  openedNotice,
  PRIVACY_ACKNOWLEDGEMENT_START,
  setAcknowledged,
} from '@/account/privacyAcknowledgementState'
import PrivacyAcknowledgement from '@/components/account/PrivacyAcknowledgement'
import ScreenDialog from '@/components/layout/ScreenDialog'
import PrivacyNoticePage from '@/components/info/PrivacyNoticePage'
import PrivacyNoticeContent from '@/legal/PrivacyNoticeContent'

// A dialog's portal needs a document: rendered in place instead.
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

const box = (html: string) => html.match(/<input [^>]*type="checkbox"[^>]*>/)![0]

describe('the Privacy Notice box at account creation', () => {
  it('is required, never ticked in advance, labelled, with the notice opened inside the app', () => {
    const html = renderToStaticMarkup(
      <PrivacyAcknowledgement checked={false} noticeOpened={false} onChange={() => {}} onReadNotice={() => {}} />,
    )
    expect(box(html)).toContain('required=""')
    expect(box(html)).not.toContain('checked=""')
    const id = html.match(/<input id="([^"]+)"/)![1]
    expect(html).toContain(`<label for="${id}"`)
    expect(html).toContain('I have read the Privacy Notice and understand how my account data will be used.')
    // An acknowledgement, never consent wording.
    expect(html).not.toMatch(/I agree|I consent|I accept/i)
    // A button in the app, never a link to another tab.
    expect(html).toMatch(/<button type="button"[^>]*>.*Read the Privacy Notice<\/button>/)
    expect(html).not.toContain('target="_blank"')
    expect(html).not.toContain('href=')
    // It is not inside the label (it would tick the box), and comes before the box: the
    // keyboard meets the notice first, the box right after coming back from it.
    expect(html.match(/<label[^>]*>.*?<\/label>/)![0]).not.toContain('<button')
    expect(html.indexOf('Read the Privacy Notice</button>')).toBeLessThan(html.indexOf('type="checkbox"'))
  })

  it('cannot be ticked before the notice has been opened (no extra sentence)', () => {
    const html = renderToStaticMarkup(
      <PrivacyAcknowledgement checked={false} noticeOpened={false} onChange={() => {}} onReadNotice={() => {}} />,
    )
    expect(box(html)).toContain('disabled=""')
    expect(box(html)).not.toContain('checked=""')
    const [, hintId] = box(html).match(/aria-describedby="([^"]+)"/)!
    expect(html).toMatch(new RegExp(`id="${hintId}"[^>]*>Required to create an account\\.<`))
    expect(html).not.toContain('Open the Privacy Notice first')
  })

  it('once the notice has been opened: can be ticked, still unticked', () => {
    const html = renderToStaticMarkup(
      <PrivacyAcknowledgement checked={false} noticeOpened onChange={() => {}} onReadNotice={() => {}} />,
    )
    expect(box(html)).not.toContain('disabled=""')
    expect(box(html)).not.toContain('checked=""')
    expect(box(html)).toContain('required=""')
  })

  it('an error marks the box and is read with it (and with the way to the notice while the box is disabled)', () => {
    const error = 'To create an account, confirm that you have read the Privacy Notice.'
    const html = renderToStaticMarkup(
      <PrivacyAcknowledgement checked={false} noticeOpened onChange={() => {}} onReadNotice={() => {}} error={error} />,
    )
    expect(box(html)).toContain('aria-invalid="true"')
    const [, describedBy] = box(html).match(/aria-describedby="([^"]+)"/)!
    const errorId = describedBy.split(' ')[1]
    expect(html).toContain(`id="${errorId}"`)
    expect(html).toContain('confirm that you have read the Privacy Notice.')
    const before = renderToStaticMarkup(
      <PrivacyAcknowledgement checked={false} noticeOpened={false} onChange={() => {}} onReadNotice={() => {}} error={error} />,
    )
    const errorBefore = box(before).match(/aria-describedby="[^"]+ ([^"]+)"/)![1]
    expect(before).toMatch(new RegExp(`<button type="button" aria-describedby="${errorBefore}"`))
  })
})

describe('when the Privacy Notice box can be ticked', () => {
  it('starts disabled and unticked; opening the notice enables it without ticking it', () => {
    expect(PRIVACY_ACKNOWLEDGEMENT_START).toEqual({ noticeOpened: false, checked: false })
    // Before the notice is opened, it cannot be ticked.
    expect(setAcknowledged(PRIVACY_ACKNOWLEDGEMENT_START, true)).toEqual({ noticeOpened: false, checked: false })
    const opened = openedNotice(PRIVACY_ACKNOWLEDGEMENT_START)
    expect(opened).toEqual({ noticeOpened: true, checked: false })
    // The person ticks it (and can untick it).
    const ticked = setAcknowledged(opened, true)
    expect(ticked).toEqual({ noticeOpened: true, checked: true })
    expect(setAcknowledged(ticked, false)).toEqual({ noticeOpened: true, checked: false })
    // Opening the notice again leaves the box as it is.
    expect(openedNotice(ticked)).toEqual({ noticeOpened: true, checked: true })
    expect(openedNotice(opened)).toEqual({ noticeOpened: true, checked: false })
  })

  it('opened but unticked: still no account (the box is required)', () => {
    const opened = openedNotice(PRIVACY_ACKNOWLEDGEMENT_START)
    const values = {
      email: 'maria@example.org',
      confirmEmail: 'maria@example.org',
      password: 'long-enough',
      confirm: 'long-enough',
      displayName: '',
    }
    expect(registrationErrors({ ...values, privacyNoticeAccepted: opened.checked })).toEqual({
      privacy_notice_accepted: 'To create an account, confirm that you have read the Privacy Notice.',
    })
    expect(registrationErrors({ ...values, privacyNoticeAccepted: setAcknowledged(opened, true).checked })).toEqual({})
  })
})

describe('the Privacy Notice within Create account', () => {
  it('one way back, to the form, in the top bar; nothing to confirm at the end', () => {
    const html = renderToStaticMarkup(
      <ScreenDialog open onOpenChange={() => {}} title="Privacy Notice" onBack={() => {}} backLabel="Back to create account">
        <PrivacyNoticeContent headingLevel={3} />
      </ScreenDialog>,
    )
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).toMatch(/<button[^>]*>.*Back to create account<\/button>/)
    expect(html).not.toMatch(/>(Done|OK|Accept|I agree)</)
  })

  it('the notice reads as a normal notice: informs, offers nothing to tick, invents nothing', () => {
    const html = renderToStaticMarkup(<PrivacyNoticeContent headingLevel={3} />)
    expect(html).toContain('<h3')
    expect(html).not.toContain('<input')
    // The controller as Fundación Ibercivis identifies itself (2026-12-17).
    expect(html).toContain('Fundación Ibercivis (NIF G99330094), C. de la Corona de Aragón, 42, 50009 Zaragoza (Spain), is responsible')
    // Minimisation: an account holds email, password and an optional display name only.
    expect(html).not.toMatch(/country|birth|photo/i)
    expect(html).toContain('Children and young people')
    // No date or version label is shown.
    expect(html).not.toMatch(/last updated/i)
    // Nothing of its drafting shows.
    expect(html).not.toMatch(/draft|mvp|to be confirmed|pending|version:/i)
    // Contact: only the Data Protection Officer's address Fundación Ibercivis gave
    // (2026-12-17), a link; nothing invented (no phone).
    expect(new Set(html.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g))).toEqual(new Set(['rgpd@ibercivis.es']))
    expect(html).toContain('<a href="mailto:rgpd@ibercivis.es"')
    expect(html).not.toMatch(/ethics@|tel:|\+\d/)
    // The authority and Ibercivis' privacy policy: links that open in a new tab, said so.
    expect(html).toContain('href="https://www.aepd.es/" target="_blank" rel="noopener noreferrer"')
    expect(html).toContain('href="https://ibercivis.es/politica-de-privacidad/" target="_blank"')
    expect(html).toContain('(opens in a new tab)')
    // A full stop or bracket after an address stays outside its link.
    expect(html).toContain('rgpd@ibercivis.es</a>.')
    expect(html).toContain('</a>)')
    // No "Changes to this notice" section (removed for the MVP).
    expect(html).not.toMatch(/changes to this notice|may update this notice/i)
    // Nothing the data protection review has not provided: no periods, legal bases,
    // hosting or providers.
    expect(html).not.toMatch(/\d+\s*(day|week|month|year)s?\b/i)
    expect(html).not.toMatch(/legitimate interest|article \d|art\. \d|legal basis/i)
    expect(html).not.toMatch(/hosted|hosting|cloud|amazon|google|microsoft|server located/i)
  })

  it('minors and schools: an account, an email or the acknowledgement prove no age and are no guardian consent', () => {
    const html = renderToStaticMarkup(<PrivacyNoticeContent headingLevel={3} />)
    expect(html).toContain('Use in schools and educational activities')
    expect(html).toContain('does not show a person’s age, and is not the consent of a parent or legal guardian')
    // The conditions for minors are left to the legal/ethical review: stated in general
    // terms only, no specific requirement asserted.
    expect(html).toContain(
      'The participation of minors and the specific conditions of consent are determined in accordance with the legal requirements and the requirements of the project.',
    )
    expect(html).not.toMatch(/written consent/i)
    // The acknowledgement is explained as such, not as a consent.
    expect(html).toContain('About this notice')
    expect(html).toContain('That confirmation is not a consent to any use of your data not described here')
    // Evaluation only with aggregated figures; no third-party analytics or tracking.
    expect(html).toContain('only with aggregated figures that do not identify anyone')
    expect(html).toMatch(/no advertising, analytics or tracking cookies/)
    // Retention (2026-12-17): told as it is today — no periods set yet, rooms not purged;
    // aggregated figures told apart from personal data.
    expect(html).toContain('How long each kind of data is kept has not been set yet.')
    expect(html).not.toMatch(/indefinitely|deleted automatically after/i)
    expect(html).toContain('Aggregated figures that do not identify anyone are not personal data')
  })

  it('on its own page (/privacy): one way back, at the top; nothing to confirm at the end', () => {
    const html = renderToStaticMarkup(<PrivacyNoticePage />)
    // One way back; every other link is an address in the text (an email or a web page).
    expect(html.match(/aria-label="Back to JUSTSAFE Trivia"/g)).toHaveLength(1)
    const links = html.match(/<a [^>]*>/g) ?? []
    expect(links.filter((a) => !/href="(mailto:|https:\/\/)/.test(a))).toHaveLength(1)
    expect(html).not.toContain('<button')
    expect(html).not.toMatch(/>(Done|OK|Accept|I agree)</)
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
