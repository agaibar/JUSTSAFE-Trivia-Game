import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { AccessibilityContext } from '@/accessibility/accessibilityContext'
import {
  applyToDocument,
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type AccessibilitySettings,
} from '@/accessibility/settings'

function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings)
  const [isPanelOpen, setPanelOpen] = useState(false)

  // Layout effect: applied before paint, so saved settings never flash.
  useLayoutEffect(() => {
    applyToDocument(settings)
    saveSettings(settings)
  }, [settings])

  const updateSettings = useCallback((patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), [])

  const value = useMemo(
    () => ({ settings, updateSettings, resetSettings, isPanelOpen, setPanelOpen }),
    [settings, updateSettings, resetSettings, isPanelOpen],
  )

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
}

export default AccessibilityProvider
