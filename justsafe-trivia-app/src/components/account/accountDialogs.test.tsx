// The account's dialogs (2026-12-09), rendered to markup (no DOM test library): what
// Radix is told to do with a click outside and with Escape, the confirmations' layers and
// their actions. Real clicks and focus are checked in the browser.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AccountContext, type AccountContextValue, type AccountScreen } from '@/account/accountContext'
import type { AccountState } from '@/account/accountState'
import DeleteAccountDialog from '@/components/account/DeleteAccountDialog'
import SignInPanel from '@/components/account/SignInPanel'
import SignOutDialog from '@/components/account/SignOutDialog'
import AboutPanel from '@/components/info/AboutPanel'

vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/accessibility/useSpeech', () => ({
  useSpeech: () => ({ state: { speaking: false, source: null }, speak: () => {}, stop: () => {}, supported: true }),
}))

// What each dialog panel was given: its dismissal handlers.
type ContentProps = {
  onInteractOutside?: (event: { preventDefault: () => void }) => void
  onEscapeKeyDown?: (event: { preventDefault: () => void }) => void
  onPointerDownOutside?: (event: { preventDefault: () => void }) => void
}
const contents: ContentProps[] = []

// Portals rendered in place; the panel's props recorded, the panel rendered as usual.
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  const Content = (props: ContentProps & { children?: ReactNode }) => {
    contents.push(props)
    return <radix.Dialog.Content {...props} />
  }
  return {
    ...radix,
    Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children, Content },
  }
})

beforeEach(() => {
  contents.length = 0
})

const noop = () => {}
const renderSignIn = (screen: AccountScreen, state: AccountState = { status: 'guest' }) =>
  renderToStaticMarkup(
    <AccountContext.Provider
      value={{ state, screen, openScreen: noop, check: async () => {}, leaveEntry: noop } as unknown as AccountContextValue}
    >
      <SignInPanel />
    </AccountContext.Provider>,
  )

// A dismissal attempt: whether the handler stopped Radix from closing.
const stopped = (handler: ((event: { preventDefault: () => void }) => void) | undefined) => {
  if (!handler) return false
  const preventDefault = vi.fn()
  handler({ preventDefault })
  return preventDefault.mock.calls.length > 0
}

const buttons = (html: string) =>
  [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, inner]) => inner.replace(/<[^>]+>/g, ''))

describe('Sign in and Create account: only Back closes them', () => {
  for (const screen of ['sign-in', 'create-account', 'forgot-password'] as const) {
    it(`${screen}: a click outside and Escape do nothing; Back is there`, () => {
      const html = renderSignIn(screen)
      const [panel] = contents
      expect(stopped(panel.onInteractOutside)).toBe(true)
      expect(stopped(panel.onEscapeKeyDown)).toBe(true)
      expect(buttons(html)[0]).toMatch(/^Back/)
    })
  }

  it('"Check your email", only read: closes as any panel', () => {
    const signedIn: AccountState = {
      status: 'authenticated',
      account: { email: 'a@example.org', emailVerified: false, profile: { displayName: '', country: '', birthYear: null, photoUrl: null } },
    }
    renderSignIn('check-email', signedIn)
    expect(contents[0].onInteractOutside).toBeUndefined()
    expect(contents[0].onEscapeKeyDown).toBeUndefined()
  })

  it('other panels are unchanged (About closes with a click outside or Escape)', () => {
    renderToStaticMarkup(<AboutPanel open onOpenChange={noop} />)
    expect(contents[0].onInteractOutside).toBeUndefined()
    expect(contents[0].onEscapeKeyDown).toBeUndefined()
  })
})

describe('Sign out: a confirmation of its own over the Profile', () => {
  it('its veil and its ink-lined panel sit above the Profile (z-60)', () => {
    const html = renderToStaticMarkup(<SignOutDialog open onOpenChange={noop} onSignOut={noop} />)
    expect(html).toMatch(/class="[^"]*fixed inset-0[^"]*z-\[60\][^"]*bg-foreground\/70/)
    expect(html).toMatch(/role="dialog"[^>]*class="[^"]*z-\[60\][^"]*border-ink[^"]*shadow-ink|class="[^"]*z-\[60\][^"]*border-ink[^"]*shadow-ink[^"]*"[^>]*role="dialog"/)
    // A tap outside does nothing.
    expect(stopped(contents[0].onPointerDownOutside)).toBe(true)
    // The message and the two actions, Cancel first.
    expect(html).toContain('You will be signed out, but your account and saved game data will not be deleted.')
    expect(buttons(html)).toEqual(['Cancel', 'Sign out'])
  })
})

describe('Delete account: a confirmation of its own, with the password', () => {
  it('closed: nothing is drawn (the Profile keeps its size)', () => {
    expect(renderToStaticMarkup(<DeleteAccountDialog open={false} onOpenChange={noop} onDelete={async () => {}} />)).toBe('')
  })

  it('open: above the Profile, what is lost, the password, Cancel and the destructive action', () => {
    const html = renderToStaticMarkup(<DeleteAccountDialog open onOpenChange={noop} onDelete={async () => {}} />)
    expect(html).toMatch(/z-\[60\][^"]*border-ink/)
    expect(html).toContain('Delete your account?')
    expect(html).toContain('This deletes your account, your profile, your photo and all your saved games. It cannot be undone.')
    expect(html).toMatch(/<input[^>]*type="password"[^>]*autoComplete="current-password"|<input[^>]*autoComplete="current-password"[^>]*type="password"/i)
    expect(html).toContain('Your password, to confirm')
    expect(buttons(html)).toEqual(['Cancel', 'Delete my account'])
    // The destructive action looks it, and is the form's submit; Cancel is not.
    const tagOf = (label: string) => [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].find(([, , inner]) => inner.includes(label))?.[1] ?? ''
    expect(tagOf('Delete my account')).toContain('type="submit"')
    expect(tagOf('Delete my account')).toContain('data-variant="destructive"')
    expect(tagOf('Cancel')).toContain('type="button"')
    expect(tagOf('Cancel')).toContain('data-variant="default"')
    // A tap outside does nothing.
    expect(stopped(contents[0].onPointerDownOutside)).toBe(true)
  })
})
