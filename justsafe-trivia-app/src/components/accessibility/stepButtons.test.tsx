import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AccessibilityContext, type AccessibilityContextValue } from '@/accessibility/accessibilityContext'
import { DEFAULT_SETTINGS } from '@/accessibility/settings'
import StepSlider from '@/components/accessibility/StepSlider'
import TimeSlider from '@/components/quiz/TimeSlider'

const noop = () => {}

function withSettings(simpleControls: boolean, node: React.ReactNode) {
  const value: AccessibilityContextValue = {
    settings: { ...DEFAULT_SETTINGS, simpleControls },
    updateSettings: noop,
    resetSettings: noop,
    isPanelOpen: false,
    setPanelOpen: noop,
  }
  return renderToStaticMarkup(<AccessibilityContext.Provider value={value}>{node}</AccessibilityContext.Provider>)
}

describe('controls for values: slider or buttons', () => {
  it('sliders by default: the same range input as before', () => {
    const html = withSettings(false, <TimeSlider value={40} onChange={noop} />)
    expect(html).toContain('type="range"')
    expect(html).not.toContain('type="radio"')
  })

  it('buttons: one native radio per existing value, in a named group, the chosen one checked', () => {
    const html = withSettings(true, <TimeSlider value={40} onChange={noop} />)
    expect(html).not.toContain('type="range"')
    expect(html).toMatch(/<fieldset[^>]*><legend[^>]*>Time per question<\/legend>/)
    expect(html.match(/type="radio"/g)).toHaveLength(5)
    // The same values, shown short and said in full.
    for (const [mark, words] of [
      ['30 s', '30 seconds'],
      ['40 s', '40 seconds'],
      ['50 s', '50 seconds'],
      ['60 s', '60 seconds'],
      ['No limit', 'No time limit'],
    ]) {
      expect(html).toContain(`<span aria-hidden="true">${mark}</span><span class="sr-only">${words}</span>`)
    }
    expect(html.match(/checked=""/g)).toHaveLength(1)
    expect(html).toMatch(/checked=""[^>]*\/?>(?:<span aria-hidden="true">)40/)
    // The hint stays linked to the group.
    const [, hintId] = html.match(/<fieldset[^>]*aria-describedby="([^"]+)"/)!
    expect(html).toContain(`id="${hintId}"`)
  })

  it('a slider can be forced either way, and works outside the accessibility provider', () => {
    const steps = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ]
    const props = { label: 'Pick', steps, value: 'a', onChange: noop, start: null, end: null }
    expect(renderToStaticMarkup(<StepSlider {...props} />)).toContain('type="range"')
    expect(renderToStaticMarkup(<StepSlider {...props} mode="buttons" />)).toContain('type="radio"')
  })
})
