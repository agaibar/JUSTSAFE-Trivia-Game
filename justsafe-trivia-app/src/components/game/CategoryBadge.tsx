import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import type { Category } from '@/types/question'

type CategoryBadgeProps = {
  category: Category
}

function CategoryBadge({ category }: CategoryBadgeProps) {
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-input bg-secondary px-3 py-1 text-base font-semibold text-secondary-foreground">
      <Icon aria-hidden="true" className="size-5 text-primary" />
      {category.name}
    </span>
  )
}

export default CategoryBadge
