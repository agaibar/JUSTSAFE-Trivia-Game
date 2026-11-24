import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import DifficultyChoice from '@/components/quiz/DifficultyChoice'
import { levelsOf, toggleLevel } from '@/components/quiz/difficulty'

describe('difficulty choice', () => {
  it('plays one level or both', () => {
    expect(levelsOf('basic')).toEqual(['basic'])
    expect(levelsOf('challenge')).toEqual(['challenge'])
    expect(levelsOf('both')).toEqual(['basic', 'challenge'])
  })

  it('ticking the other level selects both; unticking one of both leaves the other', () => {
    expect(toggleLevel('basic', 'challenge')).toBe('both')
    expect(toggleLevel('challenge', 'basic')).toBe('both')
    expect(toggleLevel('both', 'challenge')).toBe('basic')
    expect(toggleLevel('both', 'basic')).toBe('challenge')
  })

  it('never leaves no level selected', () => {
    expect(toggleLevel('basic', 'basic')).toBe('basic')
    expect(toggleLevel('challenge', 'challenge')).toBe('challenge')
  })

  it('shows the two levels as checkboxes, with no separate Both control', () => {
    const one = renderToStaticMarkup(<DifficultyChoice value="challenge" onChange={() => {}} />)
    expect(one.match(/type="checkbox"/g)).toHaveLength(2)
    expect(one.match(/checked=""/g)).toHaveLength(1)
    expect(one).not.toContain('<button')

    // Both levels played: both boxes ticked.
    const both = renderToStaticMarkup(<DifficultyChoice value="both" onChange={() => {}} />)
    expect(both.match(/checked=""/g)).toHaveLength(2)
  })
})
