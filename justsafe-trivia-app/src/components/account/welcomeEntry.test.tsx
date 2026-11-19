import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import AccessibilityProvider from '@/accessibility/AccessibilityProvider'
import { AccountContext, type AccountContextValue } from '@/account/accountContext'
import { GUEST_CONFIRM_EXPLANATION, GUEST_CONFIRM_TITLE } from '@/account/accountText'
import WelcomeEntryScreen from '@/components/account/WelcomeEntryScreen'

const noop = () => {}
// Only what the Welcome screen reads from the account.
const account = { openScreen: noop, leaveEntry: noop } as unknown as AccountContextValue

const render = () =>
  renderToStaticMarkup(
    <AccessibilityProvider>
      <AccountContext.Provider value={account}>
        <WelcomeEntryScreen onOpenHowToPlay={noop} onOpenAbout={noop} onOpenPrivacy={noop}>
          {null}
        </WelcomeEntryScreen>
      </AccountContext.Provider>
    </AccessibilityProvider>,
  )

describe('the Welcome screen (first access)', () => {
  it('welcomes, with the three ways in, the guest first', () => {
    const html = render()
    expect(html).toMatch(/<h1[^>]*>Welcome to JUSTSAFE Trivia<\/h1>/)
    expect(html).toContain('Explore climate knowledge, learn and build your resilience.')
    const guest = html.indexOf('Continue as a guest')
    const signIn = html.indexOf('>Sign in<')
    const create = html.indexOf('>Create account<')
    expect(guest).toBeGreaterThan(-1)
    expect(guest).toBeLessThan(signIn)
    expect(signIn).toBeLessThan(create)
    // Each option: named by its title, described by its line.
    expect(html).toContain('Play now. Your games are kept on this device.')
    expect(html).toContain('Use your JUSTSAFE Trivia account.')
    expect(html).toContain('Save your finished games and see your progress.')
    expect(html.match(/aria-describedby=/g)).toHaveLength(3)
    // Guest is the primary action.
    expect(html).toMatch(/bg-primary text-primary-foreground[^"]*"[^>]*>.*?Continue as a guest/)
  })

  it('has its own header (How to play, About, Accessibility; no Back, no Menu) and the EU emblem', () => {
    const html = render()
    expect(html).toContain('How to play')
    expect(html).toContain('About')
    expect(html).toContain('Accessibility')
    expect(html).not.toMatch(/>Back</)
    expect(html).not.toMatch(/>Menu</)
    expect(html).toContain('alt="Funded by the European Union"')
    expect(html).toContain('Grant Agreement No. 101215174')
  })

  it('confirms going on as a guest (where the games are kept)', () => {
    expect(GUEST_CONFIRM_TITLE).toBe('Continue as a guest?')
    expect(GUEST_CONFIRM_EXPLANATION).toBe(
      'Your games and progress will be saved on this device. You can sign in or create an account later.',
    )
    // The guest option opens the confirmation (a dialog), not Home at once.
    expect(render()).toMatch(/aria-haspopup="dialog"[^>]*>.*?Continue as a guest/)
  })
})
