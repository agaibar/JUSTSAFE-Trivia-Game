// What the game screens on several devices show (C3 feedback), rendered to markup: there is
// no DOM test library, so only what a first render shows is checked here; the taps
// themselves are covered by the headless browser runs.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import RemovePlayerDialog from '@/components/multiplayer/RemovePlayerDialog'
import RoomGameMenu from '@/components/multiplayer/RoomGameMenu'
import TriviaPlayersPanel, { type TriviaPlayerKit } from '@/components/trivia/TriviaPlayersPanel'
import QuestionView from '@/components/views/QuestionView'
import RoomSetupView from '@/components/views/RoomSetupView'
import TriviaChooseView from '@/components/views/TriviaChooseView'
import TriviaDieView from '@/components/views/TriviaDieView'
import { dieFaces } from '@/core/trivia/die'
import { FACILITATOR_MODE_DESCRIPTION, ROOM_MENU_DESCRIPTION } from '@/multiplayer/lobbyText'
import type { Category, CategoryId, Question } from '@/types/question'

// Reading aloud needs the browser's speech: not part of what is checked here.
vi.mock('@/accessibility/useAutoRead', () => ({ useAutoRead: () => {} }))
vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/audio/useSoundCue', () => ({ useSoundCue: () => () => {} }))
// The screens read the game-sounds setting (to time their readings): the defaults.
vi.mock('@/accessibility/accessibilityContext', async () => {
  const { createContext } = await import('react')
  const { DEFAULT_SETTINGS } = await import('@/accessibility/settings')
  return { useAccessibility: () => ({ settings: DEFAULT_SETTINGS }), AccessibilityContext: createContext(null) }
})

// A dialog's portal needs a document: rendered in place instead.
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

const QUESTION: Question = {
  id: 'cs1',
  categoryId: 'climate-science',
  difficulty: 'basic',
  prompt: 'Why is it warming?',
  options: [
    { id: 'a', text: 'Fossil fuels' },
    { id: 'b', text: 'The Sun' },
    { id: 'c', text: 'Volcanoes' },
    { id: 'd', text: 'Seasons' },
  ],
  correctOptionId: '',
  feedback: { explanation: '', takeaway: '', resilienceConnection: '' },
  validationStatus: 'mock',
}

const noop = () => {}

function question(props: Partial<Parameters<typeof QuestionView>[0]> = {}) {
  return renderToStaticMarkup(
    <QuestionView question={QUESTION} questionNumber={1} onAnswer={noop} onNext={noop} {...props} />,
  )
}

// The markup of one option: a list item when watched, a label (with its radio) when chosen.
function option(html: string, text: string, tag = 'li') {
  const items = html.split(`<${tag}`).slice(1)
  return items.find((item) => item.includes(text)) ?? ''
}

describe("the active player's choice, on the other devices", () => {
  it('shows which option they have chosen: a round tick on its edge, their name read only', () => {
    const html = question({ waitingFor: 'Ana', selectedOptionId: 'c' })
    expect(option(html, 'Volcanoes')).toContain('data-chosen="true"')
    expect(option(html, 'Volcanoes')).toContain('lucide-circle-check')
    // No line of words in the tile (2026-11-26): "Ana's choice" is for screen readers only.
    expect(option(html, 'Volcanoes')).toContain('<span class="sr-only">Ana&#x27;s choice: </span>')
    expect(html).not.toContain('title="Ana&#x27;s choice"')
    for (const other of ['Fossil fuels', 'The Sun', 'Seasons']) {
      expect(option(html, other)).not.toContain('data-chosen')
    }
  })

  it('nothing chosen yet: no option is marked', () => {
    const html = question({ waitingFor: 'Ana', selectedOptionId: null })
    expect(html).not.toContain('data-chosen')
    expect(html).not.toContain('s choice')
  })

  it('cannot be changed or confirmed from there: no radio, no Confirm', () => {
    const html = question({ waitingFor: 'Ana', selectedOptionId: 'c' })
    expect(html).not.toContain('<input')
    expect(html).not.toContain('<button type="button" data-slot="button"')
    expect(html).not.toContain('Confirm answer')
    // The same short line everywhere (2026-11-26).
    expect(html).toContain('title="Waiting for Ana…"')
  })
})

describe("the active player's own device", () => {
  it('chooses with radios and Confirm, as before', () => {
    const html = question({ selectedOptionId: null })
    expect(html.match(/type="radio"/g)).toHaveLength(4)
    expect(html).not.toMatch(/type="radio"[^>]*checked/)
    expect(html).toContain('Confirm answer')
  })

  it('after a reload, its choice is still selected (not answered)', () => {
    const html = question({ selectedOptionId: 'b' })
    expect(option(html, 'The Sun', 'label')).toMatch(/type="radio"[^>]*checked/)
    expect(html).toContain('Confirm answer')
  })
})

describe("the active player's category, before Confirm", () => {
  const category = (id: CategoryId, name: string): Category => ({ id, name, resilienceArea: '', description: '' })
  const options = [category('climate-science', 'Climate science'), category('extreme-weather', 'Extreme weather')].map(
    (c) => ({ category: c, piece: { categoryId: c.id, parts: 0, partsPerPiece: 2, state: 'locked' as const } }),
  )
  const choose = (props: Partial<Parameters<typeof TriviaChooseView>[0]> = {}) =>
    renderToStaticMarkup(<TriviaChooseView options={options} onConfirm={noop} {...props} />)

  it('the other devices see which one, a round tick on it, and cannot change or confirm it', () => {
    const html = choose({ waitingFor: 'Ana', selectedId: 'extreme-weather' })
    expect(option(html, 'Extreme weather', 'label')).toContain('data-selected="true"')
    expect(option(html, 'Extreme weather', 'label')).toContain('<span class="sr-only">Ana&#x27;s choice: </span>')
    expect(option(html, 'Extreme weather', 'label')).toContain('lucide-circle-check')
    expect(option(html, 'Climate science', 'label')).not.toContain('data-selected')
    expect(html).not.toContain('title="Ana&#x27;s choice"')
    expect(html.match(/type="radio"[^>]*disabled/g)).toHaveLength(2)
    expect(html).not.toContain('Confirm category')
  })

  it('nothing chosen yet: nothing marked', () => {
    const html = choose({ waitingFor: 'Ana', selectedId: null })
    expect(html).not.toContain('data-selected')
    expect(html).not.toContain('s choice')
  })

  it('the active device chooses as before; after a reload its choice is still selected', () => {
    expect(choose()).not.toMatch(/type="radio"[^>]*checked/)
    const html = choose({ selectedId: 'climate-science' })
    expect(option(html, 'Climate science', 'label')).toMatch(/type="radio"[^>]*checked/)
    expect(html).not.toContain('s choice')
    expect(html).toContain('Confirm category')
  })

  it('under the die after "Choose": the categories, their progress and Confirm, with no Continue', () => {
    const faces = dieFaces(options.map((o) => o.category.id))
    const html = renderToStaticMarkup(
      <TriviaDieView
        faces={faces}
        categories={options.map((o) => o.category)}
        roll={{ kind: 'choose' }}
        choice={<TriviaChooseView options={options} afterRoll onConfirm={noop} />}
        onRoll={noop}
        onContinue={noop}
      />,
    )
    expect(html).toContain('data-result="choose"')
    expect(html).toContain('aria-labelledby="choose-title"')
    expect(html).toContain('<span class="sr-only">You rolled: </span>Choose a category')
    expect(html.match(/type="radio"/g)).toHaveLength(2)
    expect(html).toContain('0 of 2 parts')
    expect(html).toContain('Confirm category')
    expect(html).not.toContain('>Continue<')
  })

  it('after a category result: a 5-second countdown to the question, on the device whose turn it is only', () => {
    const faces = dieFaces(options.map((o) => o.category.id))
    const die = (props: Partial<Parameters<typeof TriviaDieView>[0]>) =>
      renderToStaticMarkup(
        <TriviaDieView
          faces={faces}
          categories={options.map((o) => o.category)}
          roll={{ kind: 'category', categoryId: 'climate-science' }}
          onRoll={noop}
          onContinue={noop}
          autoContinue={{ seconds: 5, paused: false }}
          {...props}
        />,
      )
    expect(die({})).toContain('Continues in 5 seconds')
    expect(die({})).toContain('>Continue<')
    // Off in Accessibility, or another player's result: Continue only (no countdown).
    expect(die({ autoContinue: undefined })).not.toContain('Continues in')
    expect(die({ waitingFor: 'Ana' })).not.toContain('Continues in')
    // "Choose a category" is never timed.
    expect(
      die({ roll: { kind: 'choose' }, choice: <TriviaChooseView options={options} afterRoll onConfirm={noop} /> }),
    ).not.toContain('Continues in')
  })

  it('on another device, says who rolled "Choose"', () => {
    expect(choose({ waitingFor: 'Ana', afterRoll: true })).toContain('<span class="sr-only">Ana rolled: </span>Choose a category')
  })
})

describe('players who cannot act now', () => {
  const players: TriviaPlayerKit[] = [
    { id: '1', name: 'Host', pieces: [] },
    { id: '2', name: 'Ana', pieces: [], away: 'disconnected' },
    { id: '3', name: 'Luis', pieces: [], away: 'inactive' },
    { id: '4', name: 'Eva', pieces: [], away: 'left' },
  ]
  const html = renderToStaticMarkup(<TriviaPlayersPanel players={players} activePlayerId="1" />)
  const row = (name: string) => html.split('<li').find((item) => item.includes(`>${name}<`)) ?? ''

  it('stay in the list, greyed out, with the reason in words', () => {
    expect(row('Ana')).toContain('data-away="disconnected"')
    expect(row('Ana')).toContain('opacity-60')
    expect(row('Ana')).toContain('Connection lost')
    expect(row('Luis')).toContain('Away')
    expect(row('Eva')).toContain('Left the game')
  })

  it('a connected player looks as before', () => {
    expect(row('Host')).not.toContain('data-away')
    expect(row('Host')).not.toContain('opacity-60')
    expect(row('Host')).toContain('Playing now')
  })
})

describe('the Menu during a game on several devices', () => {
  const menu = (open: boolean) =>
    renderToStaticMarkup(
      <RoomGameMenu open={open} onOpenChange={noop} onOpenAccessibility={noop} onOpenHowToPlay={noop} onLeave={noop} />,
    )

  it('has Leave the game, with the game options, and says it is not a pause', () => {
    const html = menu(true)
    for (const item of ['Back to the game', 'Accessibility', 'How to play', 'Leave the game']) {
      expect(html).toContain(item)
    }
    expect(html).toContain(ROOM_MENU_DESCRIPTION)
    expect(html).not.toContain('Game paused')
  })

  it('shows nothing until it is opened', () => {
    expect(menu(false)).not.toContain('Leave the game')
  })
})

describe('facilitator mode and removing a player (B9)', () => {
  it('the room set-up offers Facilitator mode, off, with what it changes', () => {
    const html = renderToStaticMarkup(<RoomSetupView categories={[]} bank={[]} onCreated={noop} onBack={noop} />)
    expect(html).toContain('Facilitator mode')
    expect(html).toContain(FACILITATOR_MODE_DESCRIPTION.replace(/'/g, '&#x27;'))
    expect(html).toMatch(/<input type="checkbox"(?![^>]*checked)/)
    // Off: the host is one of the players.
    expect(html).toContain('You included.')
  })

  it('asks before removing, keeping the player as the first choice', () => {
    const html = renderToStaticMarkup(<RemovePlayerDialog label="Leo" onOpenChange={noop} onConfirm={noop} />)
    expect(html).toContain('Remove Leo from the room?')
    expect(html.indexOf('Keep Leo in the room')).toBeLessThan(html.indexOf('>Remove Leo<'))
  })

  it('shows nothing while no player is being removed', () => {
    expect(renderToStaticMarkup(<RemovePlayerDialog label={null} onOpenChange={noop} onConfirm={noop} />)).not.toContain(
      'from the room?',
    )
  })
})
