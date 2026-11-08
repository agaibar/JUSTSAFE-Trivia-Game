import { useCallback } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { sounds, type SoundCue } from '@/audio/sounds'

// Plays a game cue when the player has game sounds on (Accessibility panel).
export function useSoundCue(): (cue: SoundCue) => void {
  const { settings } = useAccessibility()
  const on = settings.gameSounds
  return useCallback((cue: SoundCue) => (on ? sounds.play(cue) : undefined), [on])
}
