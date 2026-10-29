import { WORLDS } from '@/components/layout/worlds'
import type { CategoryId } from '@/types/question'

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
