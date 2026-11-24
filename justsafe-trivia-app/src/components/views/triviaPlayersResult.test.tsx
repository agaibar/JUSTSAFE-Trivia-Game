import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AccessibilityContext } from '@/accessibility/accessibilityContext'
import { DEFAULT_SETTINGS } from '@/accessibility/settings'
import TriviaPlayersResultView, { type TriviaPlayerResult } from '@/components/views/TriviaPlayersResultView'
import type { CategoryId } from '@/types/question'

// The voice and the sound need a browser (effects); the order and the numbers do not.
vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/accessibility/useAutoRead', () => ({ useAutoRead: () => {} }))
vi.mock('@/components/trivia/TriviaKitMap', () => ({ default: () => null }))

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']

// A player with `parts` parts in every piece and `correct` correct answers in all.
function player(id: string, name: string, parts: number, correct: number): TriviaPlayerResult {
  return {
    id,
    name,
    questionsPlayed: correct + 2,
    pieces: ALL.map((categoryId, i) => ({
      category: { id: categoryId, name: categoryId, resilienceArea: '', description: '' },
      piece: { categoryId, parts, partsPerPiece: 2, state: parts === 2 ? 'complete' : parts ? 'in-progress' : 'locked' },
      stats: { categoryId, correct: i === 0 ? correct : 0, answered: i === 0 ? correct + 2 : 0 },
      questions: [],
    })),
  }
}

function render(players: TriviaPlayerResult[], firstId?: string) {
  const settings = DEFAULT_SETTINGS
  return renderToStaticMarkup(
    <AccessibilityContext.Provider
      value={{ settings, updateSettings: () => {}, resetSettings: () => {}, isPanelOpen: false, setPanelOpen: () => {} }}
    >
      <TriviaPlayersResultView players={players} firstId={firstId} onExit={() => {}} />
    </AccessibilityContext.Provider>,
  )
}

describe('Trivia results with several players', () => {
  const players = [player('p1', 'Ana', 1, 3), player('p2', 'Luis', 2, 9), player('p3', 'Marta', 1, 5), player('p4', 'Pau', 1, 3)]

  it('show the strongest result first: the Kit completed, then correct answers; equal ones in setup order', () => {
    const html = render(players, 'p2')
    const at = (name: string) => html.indexOf(`>${name}<`)
    expect(at('Luis')).toBeLessThan(at('Marta'))
    expect(at('Marta')).toBeLessThan(at('Ana'))
    expect(at('Ana')).toBeLessThan(at('Pau'))
    // Each keeps their own number; no positions or podium.
    expect(html).not.toMatch(/1st|2nd|3rd|Podium/)
  })

  it('the player who completed the Kit comes first even with fewer correct answers', () => {
    const html = render([player('p1', 'Ana', 1, 12), player('p2', 'Luis', 2, 9)], 'p2')
    expect(html.indexOf('>Luis<')).toBeLessThan(html.indexOf('>Ana<'))
  })

  it('closed cards: the nickname, the Kit, who completed it first; the pieces only once opened', () => {
    const html = render(players, 'p2')
    expect(html).toContain('<span class="sr-only">Player 2: </span>Luis')
    expect(html).not.toMatch(/Player \d — /)
    expect(html).toContain('First to complete the Kit')
    // Trivia's winner is who completed the Kit first: no "Most correct answers" here.
    expect(html).not.toContain('Most correct answers')
    expect(html).toContain('0 of 4 Kit pieces')
    // Four closed players, no piece built yet.
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(4)
    expect(html).not.toContain('data-category=')
  })
})
