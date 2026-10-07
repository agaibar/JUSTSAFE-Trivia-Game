import { describe, expect, it } from 'vitest'
import { howToPlaySpeech, INTRO, SECTIONS, STEPS } from '@/components/info/howToPlayContent'

describe('How to play read-aloud text', () => {
  const speech = howToPlaySpeech(['Climate Science', 'Extreme Weather', 'Climate Justice', 'Disinformation'])

  it('follows the page order: title, intro, numbered steps, categories, sections', () => {
    expect(speech[0]).toBe('How to play.')
    expect(speech[1]).toBe(INTRO)
    expect(speech.slice(2, 2 + STEPS.length)).toEqual(
      STEPS.map((s, i) => `Step ${i + 1}. ${s.title}. ${s.text}`),
    )
    expect(speech[2 + STEPS.length]).toMatch(
      /^The four categories: Climate Science, Extreme Weather, Climate Justice and Disinformation\./,
    )
    expect(speech.at(-1)).toBe(SECTIONS.at(-1)?.paragraphs.at(-1))
  })

  it('is generated from the same content as the page (no separate copy)', () => {
    for (const section of SECTIONS) expect(speech).toContain(`${section.heading}.`)
  })
})
