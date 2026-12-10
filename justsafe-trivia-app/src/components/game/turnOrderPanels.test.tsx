// One device (2026-11-24): the players during a game are shown in turn order from the
// player whose turn it is, with the engine's own rotation (turnOrder), never a second order.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlayersOverview, { type PlayerProgress } from '@/components/quiz/PlayersOverview'
import TriviaKitRow from '@/components/trivia/TriviaKitRow'
import TriviaPlayersPanel, { type TriviaPlayerKit } from '@/components/trivia/TriviaPlayersPanel'
import { turnOrder } from '@/core/random'
import { nextPlayerIndex } from '@/core/trivia/triviaEngine'
import type { PlayerColor } from '@/types/quiz'

const names = ['Alba', 'Adrians', 'Dani', 'Laude']
const colors: PlayerColor[] = ['pink', 'blue', 'green', 'purple']
// The rendered names, in document order.
const order = (html: string) => [...html.matchAll(/data-reorder-key="(\d)"/g)].map(([, id]) => names[Number(id)])

describe('Trivia, One device: the players in turn order', () => {
  const kits: TriviaPlayerKit[] = names.map((name, i) => ({ id: String(i), name, number: i + 1, color: colors[i], pieces: [] }))
  const panel = (active: number) =>
    renderToStaticMarkup(<TriviaPlayersPanel players={turnOrder(kits, active)} activePlayerId={String(active)} lead />)

  it('the player whose turn it is first, then the others as they play next', () => {
    expect(order(panel(0))).toEqual(['Alba', 'Adrians', 'Dani', 'Laude'])
    expect(order(panel(1))).toEqual(['Adrians', 'Dani', 'Laude', 'Alba'])
    expect(order(panel(2))).toEqual(['Dani', 'Laude', 'Alba', 'Adrians'])
  })

  it('follows the turns the engine passes (a wrong answer: the next player)', () => {
    let active = 0
    for (let turn = 0; turn < 8; turn++) {
      const shown = order(panel(active))
      expect(shown[0]).toBe(names[active])
      expect(shown[1]).toBe(names[nextPlayerIndex(active, names.length, false)])
      active = nextPlayerIndex(active, names.length, false)
    }
  })

  it('keeps each player their colour and their name, without numbers', () => {
    const html = panel(2)
    const row = (name: string) => html.split('<li').find((item) => item.includes(`>${name}<`)) ?? ''
    expect(row('Dani')).toContain('data-player-color="green"')
    expect(row('Alba')).toContain('data-player-color="pink"')
    // The setup number is said to screen readers only ("Player 1: Alba").
    expect(row('Alba')).toContain('<span class="sr-only">Player 1: </span>Alba')
  })

  it('from 1024px, the player whose turn it is is on their Kit (still said in the list)', () => {
    const html = panel(1)
    const active = html.split('<li').find((item) => item.includes('aria-current="true"')) ?? ''
    expect(active).toContain('>Adrians<')
    expect(active).toContain('lg:sr-only')
    expect(active).toContain('Playing now')
    // No sliding bar: the first place is the Kit's.
    expect(html).not.toContain('trivia-turn-indicator')
  })

  it("the Kit carries the player's name, colour and play mark on its top band", () => {
    const html = renderToStaticMarkup(
      <TriviaKitRow playerId="1" pieces={[]} owner={{ name: 'Adrians', number: 2, color: 'blue', lead: true }} />,
    )
    const band = html.split('data-kit-lead=""')[1]?.split('</div>')[0] ?? ''
    expect(band).toContain('data-player-color="blue"')
    expect(band).toContain('>Adrians<')
    expect(band).toContain('data-playing-mark')
  })

  // Several devices lead too since 2026-12-10 (triviaLead.test.tsx); the panel on its own.
  it('without lead: setup order and the sliding turn bar', () => {
    const html = renderToStaticMarkup(<TriviaPlayersPanel players={kits} activePlayerId="2" />)
    expect(order(html)).toEqual(names)
    expect(html).toContain('trivia-turn-indicator')
  })
})

describe('Quiz, One device: the players in turn order', () => {
  const players = names.map((name, i) => ({
    id: String(i),
    name,
    number: i + 1,
    color: colors[i],
    score: { correct: 0, answered: 0 },
  })) satisfies PlayerProgress[]
  const overview = (active: number) => renderToStaticMarkup(<PlayersOverview players={turnOrder(players, active)} activePlayerId={String(active)} />)
  const shown = (html: string) => [...names].sort((a, b) => html.indexOf(`>${a}<`) - html.indexOf(`>${b}<`))

  it('the player whose turn it is on the left, with the gold play mark', () => {
    const html = overview(2)
    expect(shown(html)).toEqual(['Dani', 'Laude', 'Alba', 'Adrians'])
    const first = html.split('<li')[1]
    expect(first).toContain('aria-current="true"')
    expect(first).toContain('data-playing-mark')
    expect(html.match(/data-playing-mark/g)).toHaveLength(1)
  })
})
