// Read more with the question bank's content (2026-11-30): Remember, Why (the rest of the
// explanation), the
// resilience connection only when the question has one, and the source as a named link.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Sprout } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import ExplanationDialog from '@/components/game/ExplanationDialog'
import { LEARNING_TEXT } from '@/components/game/gameText'
import { makeQuestion } from '@/core/testFixtures'
import type { Question } from '@/types/question'

vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

function render(question: Question) {
  return renderToStaticMarkup(
    <ExplanationDialog
      open
      onOpenChange={() => {}}
      question={question}
      connectionHeading={LEARNING_TEXT.inPractice}
      ConnectionIcon={Sprout}
    />,
  )
}

describe('Read more', () => {
  const bankQuestion: Question = {
    ...makeQuestion('JS-0001'),
    feedback: { takeaway: 'Floods can rise fast.', explanation: 'Floods can rise fast. Move to higher ground early.' },
    source: { label: 'ipcc.ch', url: 'https://www.ipcc.ch/report/ar6/wg2/' },
  }

  it('shows Remember, then Why without Remember’s sentence, then the source; no connection when the question has none', () => {
    const html = render(bankQuestion)
    const remember = html.indexOf('>Floods can rise fast.<')
    const why = html.indexOf(`>${LEARNING_TEXT.why}<`)
    const source = html.indexOf(`>${LEARNING_TEXT.source}<`)
    expect(remember).toBeGreaterThan(-1)
    expect(why).toBeGreaterThan(remember)
    expect(source).toBeGreaterThan(why)
    expect(html).toContain('>Move to higher ground early.<')
    // Remember's sentence appears once only.
    expect(html.split('Floods can rise fast.')).toHaveLength(2)
    expect(html).not.toContain(LEARNING_TEXT.inPractice)
  })

  it('an explanation that is only the Remember sentence: no Why section', () => {
    const html = render({ ...bankQuestion, feedback: { takeaway: 'Floods can rise fast.', explanation: 'Floods can rise fast.' } })
    expect(html).not.toContain(`>${LEARNING_TEXT.why}<`)
    expect(html.split('Floods can rise fast.')).toHaveLength(2)
    expect(html).toContain(`>${LEARNING_TEXT.source}<`)
  })

  it('the source: its name as a link opening in a new tab, said for screen readers', () => {
    const html = render(bankQuestion)
    const link = html.slice(html.indexOf('<a '), html.indexOf('</a>'))
    expect(link).toContain('href="https://www.ipcc.ch/report/ar6/wg2/"')
    expect(link).toContain('target="_blank"')
    expect(link).toContain('rel="noopener noreferrer"')
    expect(link).toContain('ipcc.ch')
    expect(link).toContain(LEARNING_TEXT.opensInNewTab)
  })

  it('a question with a connection still shows it; without a source, no source section', () => {
    const html = render({ ...makeQuestion('q'), source: undefined })
    expect(html).toContain(LEARNING_TEXT.inPractice)
    expect(html).not.toContain(`>${LEARNING_TEXT.source}<`)
  })
})
