import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import OptionGroup from '@/components/accessibility/OptionGroup'
import DifficultyChoice from '@/components/quiz/DifficultyChoice'

// The set-ups' hints on their legend's row (large screens): the legend is floated, so the
// group keeps its name through aria-labelledby, and the hint stays its description.
describe('hint on the legend row', () => {
  it('keeps the group named by its legend and described by its hint', () => {
    const html = renderToStaticMarkup(
      <OptionGroup
        inlineHint
        legend="Players"
        hint="You included."
        options={[
          { value: '2', label: '2' },
          { value: '3', label: '3' },
        ]}
        value="2"
        onChange={() => {}}
      />,
    )
    const labelledBy = html.match(/<fieldset[^>]*aria-labelledby="([^"]+)"/)?.[1]
    const describedBy = html.match(/<fieldset[^>]*aria-describedby="([^"]+)"/)?.[1]
    expect(html).toContain(`<legend id="${labelledBy}"`)
    expect(html).toContain(`id="${describedBy}"`)
    expect(html).toContain('You included.')
  })

  it('changes nothing for a group that does not ask for it', () => {
    const html = renderToStaticMarkup(<DifficultyChoice value="basic" onChange={() => {}} />)
    expect(html).not.toContain('lg:float-left')
    expect(html).toContain('aria-labelledby')
  })
})
