import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'

type CategoryBadgeProps = {
  category: Category
}

// V5.2: the chip takes its category colour (white on it 6.7:1 or more), the icon sits on
// a white disc. The name is always shown: colour is never the only cue.
const CATEGORY_CHIP: Record<CategoryId, string> = {
  'climate-science': 'bg-cs text-cs',
  'extreme-weather': 'bg-ew text-ew',
  'climate-justice': 'bg-cj text-cj',
  disinformation: 'bg-di text-di',
}

function CategoryBadge({ category }: CategoryBadgeProps) {
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  const chip = CATEGORY_CHIP[category.id]

  // A category added later without a colour: the neutral chip.
  if (!chip) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-input bg-secondary px-3 py-1 text-base font-semibold text-secondary-foreground">
        <Icon aria-hidden="true" className="size-5 text-primary" />
        {category.name}
      </span>
    )
  }

  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full py-1 pr-3.5 pl-1 text-base font-bold', chip)}>
      <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-card">
        <Icon className="size-5" />
      </span>
      <span className="text-white">{category.name}</span>
    </span>
  )
}

export default CategoryBadge
