import type { Scene } from '@/components/layout/sceneContext'
import { COMMON_WORLD, WORLDS } from '@/components/layout/worlds'
import './prismaAmbient.css'

type CategoryWorldProps = {
  scene: Scene
}

// Decorative: the category is always also given by its name, icon and colour on screen,
// and the common map carries no information. Hidden in high-contrast mode (plain ground
// instead); a new world fades in, without motion when reduced motion is on.
function CategoryWorld({ scene }: CategoryWorldProps) {
  const world = scene === 'common' ? COMMON_WORLD : scene ? WORLDS[scene] : undefined
  if (!world) return null

  return (
    <div aria-hidden="true" className="category-world" data-category={scene}>
      <picture key={scene}>
        <source media="(orientation: portrait)" srcSet={world.tall} />
        <img src={world.wide} alt="" decoding="async" draggable={false} />
      </picture>
    </div>
  )
}

export default CategoryWorld
