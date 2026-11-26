import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import PreGameView from '@/components/game/PreGameView'
import { PRE_GAME_TEXT, preGameContent, preGameSpeech } from '@/components/game/preGameText'

// Listen without a speech engine (as in the info panels' tests).
vi.mock('@/accessibility/useSpeech', () => ({
  useSpeech: () => ({ state: { speaking: false, source: null }, speak: () => {}, stop: () => {}, supported: true }),
}))

const ALL = ['Climate Science', 'Extreme Weather', 'Climate Justice', 'Disinformation']
const one = [{ name: 'Ana' }]
const three = [{ name: 'Ana' }, { name: 'Ben' }, { name: 'Caro' }]
const base = { partsPerPiece: 3, questionsPerPlayer: 5, categories: ALL, totalCategories: 4 }

describe('pre-game screen', () => {
  it('says what each of the four local games is about, in a few points', () => {
    const cases = [
      preGameContent({ ...base, mode: 'trivia', players: one }),
      preGameContent({ ...base, mode: 'quiz', players: one }),
      preGameContent({ ...base, mode: 'trivia', players: three }),
      preGameContent({ ...base, mode: 'quiz', players: three }),
    ]
    expect(cases.map((c) => c.eyebrow)).toEqual([
      'Single Player · Trivia',
      'Single Player · Quiz',
      'One device · Trivia',
      'One device · Quiz',
    ])
    // Short: a title, one intro line and three points each.
    for (const c of cases) expect(c.points).toHaveLength(3)
  })

  it('One device says the turn rule', () => {
    const together = preGameContent({ ...base, mode: 'trivia', players: three })
    expect(together.points.map((p) => p.text).join(' ')).toContain('A wrong answer passes the turn')
  })

  it('the Quiz says the questions and the categories chosen', () => {
    const all = preGameContent({ ...base, mode: 'quiz', players: one })
    expect(all.points[0].text).toBe('Answer 5 questions from all 4 categories.')
    const two = preGameContent({ ...base, mode: 'quiz', players: three, questionsPerPlayer: 10, categories: ALL.slice(0, 2) })
    expect(two.points[0].text).toBe('Each player answers their own 10 questions, from Climate Science and Extreme Weather.')
  })

  it('reads the welcome and who plays aloud (the order is drawn by Start game)', () => {
    const content = preGameContent({ ...base, mode: 'quiz', players: three })
    const speech = preGameSpeech(content, three)
    expect(speech[0]).toBe(content.title)
    expect(speech.at(-1)).toBe('Players: Ana, Ben, Caro.')
    expect(speech.join(' ')).not.toContain('goes first')
  })

  it('shows who plays (no order yet), the game and Start game with the way back to the set-up', () => {
    const colored = three.map((p, i) => ({ ...p, color: (['green', 'pink', 'blue'] as const)[i] }))
    const html = renderToStaticMarkup(
      <PreGameView
        mode="trivia"
        content={preGameContent({ ...base, mode: 'trivia', players: three })}
        players={colored}
        summary={['Trivia · 3 players · Basic', 'No time limit']}
        onStart={() => {}}
        onBack={() => {}}
      />,
    )
    expect(html).toContain('<h1')
    expect(html).toContain(PRE_GAME_TEXT.players)
    expect(html).not.toContain(PRE_GAME_TEXT.turnOrder)
    expect(html.match(/<li/g)?.length).toBe(3 + 3) // three points, three players
    expect(html).toContain('No time limit')
    expect(html).toContain(PRE_GAME_TEXT.start)
    expect(html).toContain(PRE_GAME_TEXT.backToSetup)
    // The set-up's order, each with their colour, and no position number (2026-11-26).
    expect(html.indexOf('Ana')).toBeLessThan(html.indexOf('Ben'))
    expect(html.indexOf('Ben')).toBeLessThan(html.indexOf('Caro'))
    expect([...html.matchAll(/data-player-color="(\w+)"/g)].map((m) => m[1])).toEqual(['green', 'pink', 'blue'])
    expect(html).not.toMatch(/tabular-nums">\d</)
    expect(html).not.toContain('goes first')
  })

  it('Single Player has no turn order', () => {
    const html = renderToStaticMarkup(
      <PreGameView
        mode="quiz"
        content={preGameContent({ ...base, mode: 'quiz', players: one })}
        players={one}
        summary={['Quiz · 5 questions']}
        onStart={() => {}}
        onBack={() => {}}
      />,
    )
    expect(html).not.toContain(PRE_GAME_TEXT.players)
  })
})
