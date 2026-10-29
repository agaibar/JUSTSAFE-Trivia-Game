import type { CategoryId } from '@/types/question'

// The V5.2 colour of each category as Tailwind classes (written in full, so Tailwind
// finds them): `band` and `filled` are the category colour (white text and icons on it
// 6.7:1 or more), `text` the same colour for icons on white, `pale` its light surface.
// Never the only cue: the icon and the name are always shown with them.
export type CategoryColors = { band: string; text: string; filled: string; pale: string }

export const CATEGORY_COLORS: Record<CategoryId, CategoryColors> = {
  'climate-science': { band: 'bg-cs', text: 'text-cs', filled: 'bg-cs', pale: 'bg-cs-pale' },
  'extreme-weather': { band: 'bg-ew', text: 'text-ew', filled: 'bg-ew', pale: 'bg-ew-pale' },
  'climate-justice': { band: 'bg-cj', text: 'text-cj', filled: 'bg-cj', pale: 'bg-cj-pale' },
  disinformation: { band: 'bg-di', text: 'text-di', filled: 'bg-di', pale: 'bg-di-pale' },
}

// For categories added later (e.g. from a backend) without a colour yet.
export const FALLBACK_CATEGORY_COLORS: CategoryColors = {
  band: 'bg-primary',
  text: 'text-primary',
  filled: 'bg-primary',
  pale: 'bg-muted',
}
