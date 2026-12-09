// A guest's Profile (2026-12-09): Sign in and Create account side by side, each opening its
// own existing form — a guest never needs the Welcome screen to get an account.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AccountContext, type AccountContextValue } from '@/account/accountContext'
import LocalProfileContent from '@/components/profile/LocalProfile'

// The device's store reads the browser's storage (no server rendering): an empty profile.
vi.mock('@/history/useLocalProfile', async () => {
  const { EMPTY_PROFILE } = await import('@/history/localProfile')
  return { useLocalProfile: () => EMPTY_PROFILE }
})

const account = { state: { status: 'guest' }, openScreen: () => {} } as unknown as AccountContextValue

const html = renderToStaticMarkup(
  <AccountContext.Provider value={account}>
    <LocalProfileContent recent={null} />
  </AccountContext.Provider>,
)
const buttons = [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([tag, inner]) => ({
  tag,
  label: inner.replace(/<[^>]+>/g, ''),
}))

describe('the guest Profile', () => {
  it('offers Sign in and Create account, both opening a dialog', () => {
    const signIn = buttons.find((b) => b.label === 'Sign in')
    const create = buttons.find((b) => b.label === 'Create account')
    expect(signIn?.tag).toContain('aria-haspopup="dialog"')
    expect(create?.tag).toContain('aria-haspopup="dialog"')
    // Sign in first, as on the Welcome screen.
    expect(html.indexOf('>Sign in<')).toBeLessThan(html.indexOf('>Create account<'))
    expect(html).not.toContain('Sign in or create an account')
  })
})
