// Several devices: colours by the order players entered the room, and the draw of the order
// as the game starts (2026-11-25, Trivia and the Quiz): the order is the server's, never drawn
// on a device.
import { renderToStaticMarkup } from 'react-dom/server'
import { Dialog } from 'radix-ui'
import { describe, expect, it, vi } from 'vitest'
import { DrawBody } from '@/components/multiplayer/GameStartIntro'

// Game sounds need the Accessibility settings (their own tests: audio/sounds.test.ts).
vi.mock('@/audio/useSoundCue', () => ({ useSoundCue: () => () => {} }))
import { roomTurnOrder } from '@/multiplayer/roomGame'
import { entryColor, PLAYER_COLORS } from '@/types/quiz'
import type { RoomSnapshot } from '@/types/room'

describe('colours by the order of entry', () => {
  it('player 1 the first colour, player 2 the second… (One device’s four)', () => {
    expect([0, 1, 2, 3].map(entryColor)).toEqual([...PLAYER_COLORS])
  })
})

describe('the draw of the order as the game starts', () => {
  // The order of play as the server drew it: Caro starts.
  const order = ['Caro', 'Dani', 'Alba', 'Ben'].map((name, i) => ({ id: String(i), name, color: entryColor(i) }))
  const html = renderToStaticMarkup(
    <Dialog.Root open>
      <DrawBody order={order} startsAt={null} clockOffset={0} onDone={() => {}} />
    </Dialog.Root>,
  )

  it('shows every player, starting from the order the server sent', () => {
    const names = [...html.matchAll(/data-reorder-key="(\d)"/g)].map(([, id]) => order[Number(id)].name)
    expect(names).toEqual(['Caro', 'Dani', 'Alba', 'Ben'])
  })

  it('nothing skips it: no button (the game starts after 3 → 2 → 1)', () => {
    expect(html).not.toContain('<button')
    expect(html).not.toContain('Let&#x27;s go!')
    // The countdown's room is there from the start (three lights each side), not yet lit.
    expect(html.match(/game-start-light/g)).toHaveLength(6)
    expect(html).not.toContain('data-on')
  })

  it('3 → 2 → 1 in one fixed zone: the same place for every number (2026-11-26: no jump)', () => {
    // A fixed width and height, the number centred in it.
    expect(html).toContain('class="grid h-full w-16 shrink-0 place-items-center"')
  })

  it('says the order only once it has settled (a live region, empty while shuffling)', () => {
    expect(html).toContain('role="status"')
    expect(html).not.toContain('Caro starts!')
  })
})

describe('the order of play every device shows', () => {
  const room = (game: Partial<NonNullable<RoomSnapshot['game']>>) =>
    ({
      players: [
        { id: 1, label: 'Host' },
        { id: 2, label: 'Ana' },
        { id: 3, label: 'Luis' },
      ],
      game: {
        players: [
          { id: 1, name: 'Host' },
          { id: 2, name: 'Ana' },
          { id: 3, name: 'Luis' },
        ],
        active_player_id: 1,
        ...game,
      },
    }) as unknown as RoomSnapshot

  it("is the server's turn_order, with the names the room shows", () => {
    expect(roomTurnOrder(room({ turn_order: [3, 1, 2], active_player_id: 3 })).map((p) => p.name)).toEqual([
      'Luis',
      'Host',
      'Ana',
    ])
  })

  it('an older snapshot without it: round the seats from the active player', () => {
    expect(roomTurnOrder(room({ active_player_id: 2 })).map((p) => p.name)).toEqual(['Ana', 'Luis', 'Host'])
  })
})
