// Closing round (2026-11-26): the question path's colours and the result's three ways on.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import AnswerOption from '@/components/game/AnswerOption'
import QuestionPath from '@/components/game/QuestionPath'
import ResultActions from '@/components/results/ResultActions'
import { KIT_TERRITORIES } from '@/components/trivia/kitGeometry'
import TriviaResultView from '@/components/views/TriviaResultView'
import type { CategoryId } from '@/types/question'

vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => <i data-listen="" /> }))
vi.mock('@/audio/useResultsArrival', () => ({ useResultsArrival: () => {} }))

const steps = (html: string) => [...html.matchAll(/<li class="([^"]+)"/g)].map(([, c]) => c)

describe('the question path', () => {
  it('answered steps: green when right, orange when not; the rest white', () => {
    const html = renderToStaticMarkup(<QuestionPath current={3} total={5} results={[true, false]} />)
    const [a, b, c, d, e] = steps(html)
    expect(a).toContain('bg-success-border')
    expect(b).toContain('bg-learning-border')
    for (const pending of [c, d, e]) expect(pending).toContain('bg-card')
  })

  it('the current question, once answered, takes its colour too', () => {
    const html = renderToStaticMarkup(<QuestionPath current={2} total={3} results={[true, true]} />)
    expect(steps(html)[1]).toContain('bg-success-border')
  })
})

describe("the result's ways on", () => {
  const noop = () => {}
  it('Play again, Change settings and Back to start, on one row on phones', () => {
    const html = renderToStaticMarkup(<ResultActions onPlayAgain={noop} onChangeSettings={noop} onExit={noop} />)
    expect(html.indexOf('Play again')).toBeLessThan(html.indexOf('Change settings'))
    expect(html.indexOf('Change settings')).toBeLessThan(html.indexOf('Back to start'))
    expect(html).toContain('max-sm:grid-flow-col')
    expect(html).not.toContain('col-span-2')
  })

  it('a room: Back to start only', () => {
    const html = renderToStaticMarkup(<ResultActions onExit={noop} />)
    expect(html).not.toContain('Play again')
    expect(html).not.toContain('Change settings')
    expect(html).toContain('Back to start')
  })
})

describe('"Selected" (2026-11-26): the tick and the word, on the tile top edge', () => {
  it('the chosen answer is highlighted and tagged "✓ Selected" (every device of a room alike)', () => {
    const html = renderToStaticMarkup(
      <AnswerOption letter="A" choice={{ name: 'q', checked: true, onChange: () => {} }}>
        Rising seas
      </AnswerOption>,
    )
    expect(html).toContain('ring-2 ring-primary')
    // On the top edge (absolute): no line of its own, the tile keeps its height.
    expect(html).toMatch(/absolute top-0 right-4 inline-flex -translate-y-1\/2[^"]*"><svg[^>]*lucide-circle-check[^>]*>.*?<\/svg>Selected<\/span>/)
  })
})

describe('the Single Player Trivia result in one screen (2026-11-26)', () => {
  const ids: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
  const pieces = ids.map((id) => ({
    category: { id, name: id, resilienceArea: '', description: '' },
    piece: { categoryId: id, parts: 2, partsPerPiece: 2, state: 'complete' as const },
    stats: { categoryId: id, correct: 2, answered: 2 },
    questions: [],
  }))
  const html = renderToStaticMarkup(
    <TriviaResultView pieces={pieces} questionsPlayed={8} onPlayAgain={() => {}} onExit={() => {}} />,
  )

  it('Listen on the eyebrow row (top right of the card), never a line of its own', () => {
    const row = html.slice(html.indexOf('flex w-full items-center justify-between gap-2'), html.indexOf('<h1'))
    expect(row.match(/data-listen/g)).toHaveLength(2)
    expect(html.match(/data-listen/g)).toHaveLength(2)
  })

  it('"Your Resilience Kit" and its hint for screen readers only; the four pieces two by two', () => {
    expect(html).toContain('<div class="sr-only"><h2>')
    expect(html).toContain('lg:grid-cols-[repeat(2,minmax(0,1fr))]')
  })
})

describe('the four categories, placed as everywhere else (2026-11-26)', () => {
  it('the Kit: Climate Science top left, Extreme Weather top right, Climate Justice bottom left, Disinformation bottom right', () => {
    const corner = ({ icon }: (typeof KIT_TERRITORIES)[number]) =>
      `${icon.y < 0 ? 'top' : 'bottom'} ${icon.x < 0 ? 'left' : 'right'}`
    // Kit order: climate-science, extreme-weather, climate-justice, disinformation.
    expect(KIT_TERRITORIES.map(corner)).toEqual(['top left', 'top right', 'bottom left', 'bottom right'])
  })
})
