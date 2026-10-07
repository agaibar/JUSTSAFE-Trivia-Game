import { createContext, useContext } from 'react'
import type { AccessibilitySettings } from '@/accessibility/settings'

export interface AccessibilityContextValue {
  settings: AccessibilitySettings
  updateSettings: (patch: Partial<AccessibilitySettings>) => void
  resetSettings: () => void
  // One shared panel, opened from every entry point (header, Welcome link, game menu).
  isPanelOpen: boolean
  setPanelOpen: (open: boolean) => void
}

export const AccessibilityContext = createContext<AccessibilityContextValue | null>(null)

export function useAccessibility(): AccessibilityContextValue {
  const value = useContext(AccessibilityContext)
  if (!value) throw new Error('useAccessibility must be used inside AccessibilityProvider')
  return value
}
