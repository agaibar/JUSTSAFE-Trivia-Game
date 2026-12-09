// How the information panels and the Accessibility panel close, rendered to markup (there is
// no DOM test library: Escape and the focus returning to the opener are Radix's, checked in
// the browser). Panels that are only read close with Back in the top bar; Accessibility, a
// settings panel, also has "Done" at its end.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import AccessibilityPanel from '@/components/accessibility/AccessibilityPanel'
import AboutPanel from '@/components/info/AboutPanel'
import HowToPlayPanel from '@/components/info/HowToPlayPanel'
import PrivacyPanel from '@/components/info/PrivacyPanel'

vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
// Reading aloud needs the browser's speech: not part of what is checked here.
vi.mock('@/accessibility/useSpeech', () => ({
  useSpeech: () => ({ state: { speaking: false, source: null }, speak: () => {}, stop: () => {}, supported: true }),
}))
vi.mock('@/accessibility/accessibilityContext', async () => {
  const { createContext } = await import('react')
  const { DEFAULT_SETTINGS } = await import('@/accessibility/settings')
  return {
    useAccessibility: () => ({
      settings: DEFAULT_SETTINGS,
      updateSettings: () => {},
      resetSettings: () => {},
      isPanelOpen: true,
      setPanelOpen: () => {},
    }),
    AccessibilityContext: createContext(null),
  }
})
// A dialog's portal needs a document: rendered in place instead.
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

const noop = () => {}
const buttons = (html: string) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, inner]) => inner.replace(/<[^>]+>/g, ''))

describe('closing the panels', () => {
  it('How to play, About and the Privacy Notice: Back in the top bar, no "Done" at the end', () => {
    for (const panel of [
      <HowToPlayPanel key="h" open onOpenChange={noop} />,
      <AboutPanel key="a" open onOpenChange={noop} />,
      <PrivacyPanel key="p" open onOpenChange={noop} />,
    ]) {
      const html = renderToStaticMarkup(panel)
      expect(buttons(html)[0]).toBe('Back')
      expect(buttons(html)).not.toContain('Done')
    }
  })

  it('Accessibility (settings): Back in the top bar and "Done" at the end', () => {
    const html = renderToStaticMarkup(<AccessibilityPanel />)
    expect(buttons(html)[0]).toBe('Back')
    expect(buttons(html).at(-1)).toBe('Done')
  })
})

describe("About's funding section", () => {
  it('the heading, the grant and the emblem as one block, then the whole disclaimer', () => {
    const html = renderToStaticMarkup(<AboutPanel open onOpenChange={noop} />)
    const section = html.slice(html.indexOf('aria-labelledby="about-funding"'))
    // Heading first in the reading order, the grant right under it, then the emblem.
    const heading = section.indexOf('>Funding</h3>')
    const grant = section.indexOf('Horizon Europe · Grant Agreement No. 101215174')
    const emblem = section.indexOf('alt="Funded by the European Union"')
    expect(heading).toBeGreaterThan(-1)
    expect(heading).toBeLessThan(grant)
    expect(grant).toBeLessThan(emblem)
    // The official emblem on white, as supplied (not the Home treatment), and never
    // stretched: its height follows its width.
    expect(section).toMatch(/<img[^>]*class="h-auto max-h-16 w-auto max-w-full[^"]*bg-white/)
    // The version on white: the one without a background is Home's only (2026-12-09).
    expect(section).toContain('funded-by-eu-en.jpg')
    expect(section).not.toContain('transparent')
    // The disclaimer, verbatim, after the block.
    expect(section).toContain('Neither the European Union nor the granting authority can be held responsible for them.')
    expect(section.indexOf('Views and opinions expressed')).toBeGreaterThan(emblem)
  })
})
