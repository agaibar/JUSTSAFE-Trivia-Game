import { CloudLightning, Scale, SearchCheck, Tag, ThermometerSun, type LucideIcon } from 'lucide-react'
import type { CategoryId } from '@/types/question'

// Icons are a presentation choice, so they live in the interface, not in content.
export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  'climate-science': ThermometerSun,
  'extreme-weather': CloudLightning,
  'climate-justice': Scale,
  disinformation: SearchCheck,
}

// For categories added later (e.g. from a backend) without an icon yet.
export const FALLBACK_CATEGORY_ICON: LucideIcon = Tag
