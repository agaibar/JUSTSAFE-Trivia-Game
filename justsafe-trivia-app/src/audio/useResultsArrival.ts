import { useEffect } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { afterCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'

// A results screen opens (Quiz, Trivia; "See results"): the end-of-game sound, then its
// automatic reading (if on) once the sound is over. The same for every game mode.
export function useResultsArrival(chunks: string[]) {
  const play = useSoundCue()
  const { settings } = useAccessibility()
  useEffect(() => play('gameComplete'), [play])
  useAutoRead('result', chunks, settings.gameSounds ? afterCue('gameComplete') : 0)
}
