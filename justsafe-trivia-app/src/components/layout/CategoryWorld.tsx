import cjTall from '@/assets/worlds/climate-justice-tall.svg'
import cjWide from '@/assets/worlds/climate-justice-wide.svg'
import csTall from '@/assets/worlds/climate-science-tall.svg'
import csWide from '@/assets/worlds/climate-science-wide.svg'
import diTall from '@/assets/worlds/disinformation-tall.svg'
import diWide from '@/assets/worlds/disinformation-wide.svg'
import ewTall from '@/assets/worlds/extreme-weather-tall.svg'
import ewWide from '@/assets/worlds/extreme-weather-wide.svg'
import type { CategoryId } from '@/types/question'

// The four illustrated worlds (V5.2), as static SVG files: a wide frame for desktop and
// projectors, a tall one for phones. Plain images, so they stay out of the DOM tree, the
// focus order and the accessibility tree, and only the active one is downloaded.
const WORLDS: Record<CategoryId, { wide: string; tall: string }> = {
  'climate-science': { wide: csWide, tall: csTall },
  'extreme-weather': { wide: ewWide, tall: ewTall },
  'climate-justice': { wide: cjWide, tall: cjTall },
  disinformation: { wide: diWide, tall: diTall },
}

type CategoryWorldProps = {
  categoryId: CategoryId | null
}

// Decorative: the category is always also given by its name, icon and colour on screen.
// Hidden in high-contrast mode (plain ground instead); a new world fades in, without
// motion when reduced motion is on.
function CategoryWorld({ categoryId }: CategoryWorldProps) {
  const world = categoryId ? WORLDS[categoryId] : undefined
  if (!world) return null

  return (
    <div aria-hidden="true" className="category-world" data-category={categoryId}>
      <picture key={categoryId}>
        <source media="(orientation: portrait)" srcSet={world.tall} />
        <img src={world.wide} alt="" decoding="async" draggable={false} />
      </picture>
    </div>
  )
}

export default CategoryWorld
