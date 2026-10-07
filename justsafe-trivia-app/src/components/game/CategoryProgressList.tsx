import { Progress } from '@/components/ui/progress'
import type { Category } from '@/types/question'

export type CategoryProgress = {
  category: Category
  progress: number
}

type CategoryProgressListProps = {
  items: CategoryProgress[]
}

// One bar per category in the session, so multi-category sessions need no UI change.
function CategoryProgressList({ items }: CategoryProgressListProps) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map(({ category, progress }) => {
        const labelId = `progress-label-${category.id}`
        const rounded = Math.round(progress)
        return (
          <li key={category.id} className="flex flex-col gap-2">
            {/* Area and category on their own lines, so neither breaks mid-name. */}
            <div className="flex items-end justify-between gap-4">
              <span id={labelId} className="flex flex-col">
                <span className="font-medium">{category.resilienceArea}</span>
                <span className="text-base text-muted-foreground">{category.name}</span>
              </span>
              <span className="text-base font-medium text-muted-foreground">{rounded}%</span>
            </div>
            <Progress value={rounded} aria-labelledby={labelId} className="h-3" />
          </li>
        )
      })}
    </ul>
  )
}

export default CategoryProgressList
