import { useCallback, useSyncExternalStore } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { rateFor, speech } from '@/accessibility/speech'

// React view of the shared speech controller, with the player's reading speed applied.
export function useSpeech() {
  const state = useSyncExternalStore(speech.subscribe, speech.getState)
  const { settings } = useAccessibility()

  // `automatic`: started by automatic reading (useAutoRead), not by a Listen button.
  const speak = useCallback(
    (source: string, chunks: string[], automatic = false) =>
      speech.speak(source, chunks, { rate: rateFor(settings.speechRate), automatic }),
    [settings.speechRate],
  )

  return { state, speak, stop: speech.stop, supported: speech.isSupported() }
}
