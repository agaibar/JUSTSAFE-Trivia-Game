// Sign in and Create account when an account is already signed in on this device (a shared
// computer, e.g. in a classroom, 2026-12-09): the dialog says who is signed in and offers
// Continue or Sign out, instead of closing and returning to that account. Rendered to
// markup (no DOM test library); the sign-out that follows is checked in the browser.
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
const signedIn = (displayName: string): AccountState => ({
  status: 'authenticated',
  account: {
    email: 'ana@example.org',
    emailVerified: true,
    profile: { displayName, country: '', birthYear: null, photoUrl: null },
  },
})
const ana = signedIn('Ana')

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
    it(`${screen}: says who is signed in, with Continue and Sign out — never the form`, () => {
      const html = render(ana, screen)
      expect(html).toContain('Signed in as Ana.')
      expect(html).toContain('To use another account or create a new one, sign out first. Nothing is deleted.')
      expect(buttons(html)).toEqual(expect.arrayContaining(['Continue as Ana', 'Sign out and use another account']))
      // Continue comes first (the main action).
      expect(html.indexOf('Continue as Ana')).toBeLessThan(html.indexOf('Sign out and use another account'))
      expect(html).not.toContain('type="password"')
      expect(html).not.toContain('Save your finished games and see your progress.')
    })
  }

  it('an account without a display name is named by its email', () => {
    expect(render(signedIn('  '), 'sign-in')).toContain('Continue as ana@example.org')
  })

  it('nobody signed in: the form, as before', () => {
    for (const screen of ['create-account', 'sign-in'] as const) {
      const html = render({ status: 'guest' }, screen)
      expect(html).toContain('type="password"')
      expect(html).not.toContain('Sign out and use another account')
    }
  })
})
