import { CloudLightning, Scale, SearchCheck, Tag, ThermometerSun, type LucideIcon } from 'lucide-react'
import type { Category, CategoryId } from '@/types/question'

// Icons are a presentation choice, so they live in the interface, not in content.
const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  'climate-science': ThermometerSun,
  'extreme-weather': CloudLightning,
  'climate-justice': Scale,
  disinformation: SearchCheck,
}

type CategoryBadgeProps = {
  category: Category
}

function CategoryBadge({ category }: CategoryBadgeProps) {
  // Fallback for categories added later (e.g. from a backend) without an icon yet.
  const Icon = CATEGORY_ICONS[category.id] ?? Tag

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-input bg-secondary px-3 py-1 text-base font-semibold text-secondary-foreground">
      <Icon aria-hidden="true" className="size-5 text-primary" />
      {category.name}
    </span>
  )
}

export default CategoryBadge
