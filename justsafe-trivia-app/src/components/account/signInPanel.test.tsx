// Sign in and Create account when an account is already signed in on this device (a shared
// computer, e.g. in a classroom, 2026-12-09): the dialog says an account is active —
// naming nobody — and offers Sign out (first) or Continue, instead of closing and returning
// to that account. Rendered to markup (no DOM test library); the sign-out that follows is
// checked in account.test.ts (signOutDevice) and in the browser.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AccountContext, type AccountContextValue, type AccountScreen } from '@/account/accountContext'
import type { AccountState } from '@/account/accountState'
import SignInPanel from '@/components/account/SignInPanel'

vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/accessibility/useSpeech', () => ({
  useSpeech: () => ({ state: { speaking: false, source: null }, speak: () => {}, stop: () => {}, supported: true }),
}))
// A dialog's portal needs a document: rendered in place instead.
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

const noop = () => {}
const ana: AccountState = {
  status: 'authenticated',
  account: {
    email: 'ana.lopez@example.org',
    emailVerified: true,
    profile: { displayName: 'Ana López', country: '', birthYear: null, photoUrl: null },
  },
}

const render = (state: AccountState, screen: AccountScreen) =>
  renderToStaticMarkup(
    <AccountContext.Provider
      value={{ state, screen, openScreen: noop, check: async () => {}, leaveEntry: noop } as unknown as AccountContextValue}
    >
      <SignInPanel />
    </AccountContext.Provider>,
  )

const buttons = (html: string) =>
  [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, inner]) => inner.replace(/<[^>]+>/g, ''))

describe('Sign in / Create account with an account already signed in', () => {
  for (const screen of ['create-account', 'sign-in'] as const) {
    it(`${screen}: an account is active, with Sign out first and Continue — never the form`, () => {
      const html = render(ana, screen)
      expect(html).toContain('An account is already signed in')
      expect(html).toContain('An account is currently active on this device.')
      const labels = buttons(html)
      expect(labels).toEqual(expect.arrayContaining(['Sign out and use another account', 'Continue with the current account']))
      expect(labels.indexOf('Sign out and use another account')).toBeLessThan(labels.indexOf('Continue with the current account'))
      // Each action says what it does (described by its line).
      expect(html).toContain('End the current session and sign in or create another account.')
      expect(html).toContain('If this is your account, you can continue playing.')
      expect(html.match(/aria-describedby=/g)?.length).toBeGreaterThanOrEqual(2)
      expect(html).not.toContain('type="password"')
    })

    it(`${screen}: names nobody — neither the account's name nor its email`, () => {
      const html = render(ana, screen)
      expect(html).not.toContain('Ana')
      expect(html).not.toContain('example.org')
    })
  }

  it('nobody signed in: the form, as before', () => {
    for (const screen of ['create-account', 'sign-in'] as const) {
      const html = render({ status: 'guest' }, screen)
      expect(html).toContain('type="password"')
      expect(html).not.toContain('Sign out and use another account')
    }
  })
})
