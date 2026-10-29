// The category world (V5.2): decorative, one image per category with a phone frame.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import CategoryWorld from '@/components/layout/CategoryWorld'
import type { CategoryId } from '@/types/question'

const CATEGORIES: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']

describe('CategoryWorld', () => {
  it('shows nothing without a category (the plain ground)', () => {
    expect(renderToStaticMarkup(<CategoryWorld categoryId={null} />)).toBe('')
  })

  it.each(CATEGORIES)('shows the %s world as a decorative image, wide and tall', (id) => {
    const html = renderToStaticMarkup(<CategoryWorld categoryId={id} />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain(`data-category="${id}"`)
    expect(html).toContain('alt=""')
    expect(html).toContain(`${id}-wide.svg`)
    expect(html).toMatch(new RegExp(`media="\\(orientation: portrait\\)" srcSet="[^"]*${id}-tall\\.svg"`))
  })
})
