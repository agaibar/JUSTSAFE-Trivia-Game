// Several devices (2026-11-24): colours by the order players entered the room, and the
// transition as the game starts (the order of play, then who starts).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import GameStartIntro from '@/components/multiplayer/GameStartIntro'
import { entryColor, PLAYER_COLORS } from '@/types/quiz'

describe('colours by the order of entry', () => {
  it('player 1 the first colour, player 2 the second… (One device’s four)', () => {
    expect([0, 1, 2, 3].map(entryColor)).toEqual([...PLAYER_COLORS])
  })
})

describe('the transition as the game starts', () => {
  const players = ['Alba', 'Ben', 'Caro', 'Dani'].map((name, i) => ({ id: String(i), name, color: entryColor(i) }))
  const html = renderToStaticMarkup(<GameStartIntro players={players} firstIndex={2} onDone={() => {}} />)

  it('says the order of play from who starts, and who starts, once', () => {
    expect(html).toContain('role="status"')
    expect(html).toContain('Turn order: Caro, Dani, Alba, Ben. Caro starts!')
  })

  it('first shows the players in the order they entered, each with their colour', () => {
    const names = [...html.matchAll(/data-reorder-key="(\d)"/g)].map(([, id]) => players[Number(id)].name)
    expect(names).toEqual(['Alba', 'Ben', 'Caro', 'Dani'])
    expect(html).toContain('data-player-color="pink"')
  })
})
