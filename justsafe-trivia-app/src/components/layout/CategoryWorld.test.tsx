// The category world (V5.2): decorative, one image per category with a phone frame, and
// the common JUSTSAFE map before a category is known.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import CategoryWorld from '@/components/layout/CategoryWorld'
import type { CategoryId } from '@/types/question'

const CATEGORIES: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']

describe('CategoryWorld', () => {
  it('shows nothing without a scene (the plain ground)', () => {
    expect(renderToStaticMarkup(<CategoryWorld scene={null} />)).toBe('')
  })

  it.each(CATEGORIES)('shows the %s world as a decorative image, wide and tall', (id) => {
    const html = renderToStaticMarkup(<CategoryWorld scene={id} />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain(`data-category="${id}"`)
    expect(html).toContain('alt=""')
    expect(html).toContain(`${id}-wide.svg`)
    expect(html).toMatch(new RegExp(`media="\\(orientation: portrait\\)" srcSet="[^"]*${id}-tall\\.svg"`))
  })

  it('shows the common JUSTSAFE map as a decorative image, wide and tall', () => {
    const html = renderToStaticMarkup(<CategoryWorld scene="common" />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('data-category="common"')
    expect(html).toContain('alt=""')
    expect(html).toContain('justsafe-common-wide.svg')
    expect(html).toMatch(/media="\(orientation: portrait\)" srcSet="[^"]*justsafe-common-tall\.svg"/)
  })
})
