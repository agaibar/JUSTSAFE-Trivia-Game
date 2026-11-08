// Development only: the sound variants tried in the game from the Sound lab, kept in this
// browser. Not part of the production build (main.tsx loads it in development only).
import { chooseVariants, DEFAULT_VARIANTS, VARIANT_GROUPS, type VariantChoice, type VariantGroup } from '@/audio/cues'

const KEY = 'justsafe.dev.soundVariants'

export function storedVariants(): VariantChoice {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    const choice = { ...DEFAULT_VARIANTS }
    if (stored && typeof stored === 'object') {
      for (const group of Object.keys(DEFAULT_VARIANTS) as VariantGroup[]) {
        const name = (stored as Record<string, unknown>)[group]
        if (typeof name === 'string' && name in VARIANT_GROUPS[group]) choice[group] = name
      }
    }
    return choice
  } catch {
    return { ...DEFAULT_VARIANTS }
  }
}

export function storeVariants(choice: VariantChoice) {
  chooseVariants(choice)
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
}

// On start (development): the game uses the variants last tried.
export const applyStoredVariants = () => chooseVariants(storedVariants())
