import cjTall from '@/assets/worlds/climate-justice-tall.svg'
import cjWide from '@/assets/worlds/climate-justice-wide.svg'
import csTall from '@/assets/worlds/climate-science-tall.svg'
import csWide from '@/assets/worlds/climate-science-wide.svg'
import diTall from '@/assets/worlds/disinformation-tall.svg'
import diWide from '@/assets/worlds/disinformation-wide.svg'
import ewTall from '@/assets/worlds/extreme-weather-tall.svg'
import ewWide from '@/assets/worlds/extreme-weather-wide.svg'
import commonTall from '@/assets/worlds/justsafe-common-tall.svg'
import commonWide from '@/assets/worlds/justsafe-common-wide.svg'
import type { CategoryId } from '@/types/question'

// The four illustrated worlds (V5.2), as static SVG files: a wide frame for desktop and
// projectors, a tall one for phones. Plain images, so they stay out of the DOM tree, the
// focus order and the accessibility tree, and only the active one is downloaded. The
// Trivia Resilience Kit reuses the wide frames as the art of its pieces.
export const WORLDS: Record<CategoryId, { wide: string; tall: string }> = {
  'climate-science': { wide: csWide, tall: csTall },
  'extreme-weather': { wide: ewWide, tall: ewTall },
  'climate-justice': { wide: cjWide, tall: cjTall },
  disinformation: { wide: diWide, tall: diTall },
}

// The common JUSTSAFE map, before the die has chosen a category: paper, ink lines, the
// ochre route and small accents of the four worlds, with a clearing for the die.
// A prototype frame: it can be replaced by a final illustration without code changes.
export const COMMON_WORLD = { wide: commonWide, tall: commonTall }
