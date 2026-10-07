import { useCallback, useSyncExternalStore } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech, SPEECH_RATES } from '@/accessibility/speech'

// React view of the shared speech controller, with the player's reading speed applied.
export function useSpeech() {
  const state = useSyncExternalStore(speech.subscribe, speech.getState)
  const { settings } = useAccessibility()

  const speak = useCallback(
    (source: string, chunks: string[]) =>
      speech.speak(source, chunks, { rate: SPEECH_RATES[settings.speechRate] }),
    [settings.speechRate],
  )

  return { state, speak, stop: speech.stop, supported: speech.isSupported() }
}
