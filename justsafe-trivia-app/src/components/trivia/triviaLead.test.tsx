// Multiplayer Trivia, One device and Several devices (2026-12-10): one panel for the player
// whose turn it is — their name on the band at the top of their Resilience Kit — and the
// others in the strip beside it, in the order they play next. Rendered to markup (no DOM
// test library): the layout's classes and order are checked, the sizes in the browser.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import TriviaGame, { type TriviaRemote } from '@/components/trivia/TriviaGame'
import { makeQuestion } from '@/core/testFixtures'
import { createTriviaSession } from '@/core/trivia/triviaEngine'
import type { Category, CategoryId } from '@/types/question'
import { DEFAULT_PARTS_PER_PIECE } from '@/types/trivia'

vi.mock('@/accessibility/useAutoRead', () => ({ useAutoRead: () => {} }))
vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/audio/useSoundCue', () => ({ useSoundCue: () => () => {} }))
vi.mock('@/accessibility/accessibilityContext', async () => {
  const { createContext } = await import('react')
  const { DEFAULT_SETTINGS } = await import('@/accessibility/settings')
  return { useAccessibility: () => ({ settings: DEFAULT_SETTINGS }), AccessibilityContext: createContext(null) }
})
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const categories: Category[] = ALL.map((id) => ({ id, name: `Name of ${id}`, resilienceArea: '', description: '' }))
const bank = ALL.map((c) => makeQuestion(`${c}-1`, c))
const NAMES = ['Ana', 'Luis', 'Eva', 'Marta']
const noop = () => {}

// A game of `count` players at the roll, the turn on player `active` (0-based, setup order).
function game(count: number, active: number, remote?: Partial<TriviaRemote>) {
  const players = NAMES.slice(0, count).map((name, i) => ({ id: `p${i}`, name, color: (['blue', 'green', 'pink', 'purple'] as const)[i] }))
  const session = {
    ...createTriviaSession({ players, categoryIds: ALL, difficulty: 'basic', partsPerPiece: DEFAULT_PARTS_PER_PIECE }, bank),
    playerIndex: active,
  }
  return renderToStaticMarkup(
    <TriviaGame
      session={session}
      bank={bank}
      categories={categories}
      remote={
        remote && {
          you: 'p0',
          canAct: false,
          nextPlayerId: null,
          selectedOptionId: null,
          selectedCategoryId: null,
          away: {},
          ...remote,
        }
      }
      onRoll={noop}
      onContinue={noop}
      onChoose={noop}
      onAnswer={noop}
      onExit={noop}
    />,
  )
}

// The band on the Kit, and the players' strip: who is in it (in order), and who is only
// read there (the player whose turn it is, shown on their Kit).
const band = (html: string) => html.split('data-kit-lead=""')[1]?.split('</div>')[0] ?? ''
const strip = (html: string) =>
  html
    .split('<li')
    .filter((item) => item.includes('data-reorder-key'))
    .map((item) => ({ name: /title="([^"]+)"/.exec(item)?.[1], read: item.includes('trivia-turn-in') }))

describe('Several devices: the player whose turn it is leads, as on One device', () => {
  it('their name, colour and play mark are the top of their Kit; the others in the strip beside it', () => {
    const html = game(2, 0, {})
    expect(band(html)).toContain('>Ana<')
    expect(band(html)).toContain('data-player-color="blue"')
    expect(band(html)).toContain('data-playing-mark')
    // The Kit's band shows from 1024px too (no longer phones and tablets only).
    expect(html).toMatch(/data-kit-lead=""[^>]*class="[^"]*lg:flex/)
    // Ana first (read only), then Luis; no sliding bar across all the players.
    expect(strip(html)).toEqual([
      { name: 'Ana', read: true },
      { name: 'Luis', read: false },
    ])
    expect(html).not.toContain('trivia-turn-indicator')
  })

  it("the turn passes: the next player leads, the previous one joins the others", () => {
    const html = game(2, 1, {})
    expect(band(html)).toContain('>Luis<')
    expect(band(html)).toContain('data-player-color="green"')
    expect(strip(html).map((p) => p.name)).toEqual(['Luis', 'Ana'])
  })

  it('four players: one leads, the three others follow in the order they play next', () => {
    const html = game(4, 2, {})
    expect(band(html)).toContain('>Eva<')
    expect(strip(html).map((p) => p.name)).toEqual(['Eva', 'Marta', 'Ana', 'Luis'])
    expect(strip(html).filter((p) => p.read)).toHaveLength(1)
  })

  it("on another device the Kit is not named twice: the band says whose it is", () => {
    // This device is Ana's; it is Luis's turn.
    const html = game(2, 1, { you: 'p0' })
    const title = html.split('id="kit-row-title"')[1]?.split('</h2>')[0] ?? ''
    expect(title).toContain('<span aria-hidden="true" class="min-w-0 [overflow-wrap:anywhere]">Resilience Kit</span>')
    expect(title).not.toMatch(/aria-hidden="true"[^>]*>Luis&#x27;s Resilience Kit/)
    // Screen readers still hear whose Kit it is.
    expect(title).toContain('<span class="sr-only">Luis&#x27;s Resilience Kit</span>')
    // No second circle of their colour in the Kit's title from 1024px.
    expect(title).toMatch(/data-player-color="green"[^>]*class="[^"]*lg:hidden/)
  })

  it('on the active player\'s own device: "Your Resilience Kit", as on One device', () => {
    const html = game(2, 0, { you: 'p0', canAct: true })
    const title = html.split('id="kit-row-title"')[1]?.split('</h2>')[0] ?? ''
    expect(title).toContain('Your Resilience Kit')
  })
})

describe('One device: unchanged', () => {
  it('the same panel and the same strip as before', () => {
    const html = game(3, 1)
    expect(band(html)).toContain('>Luis<')
    expect(strip(html).map((p) => p.name)).toEqual(['Luis', 'Eva', 'Ana'])
    expect(html).not.toContain('trivia-turn-indicator')
  })
})
