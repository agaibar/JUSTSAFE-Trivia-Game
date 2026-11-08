import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccessibilityContext } from '@/accessibility/accessibilityContext'
import { DEFAULT_SETTINGS } from '@/accessibility/settings'
import { CUES, sounds, type SoundCue } from '@/audio/sounds'
import { useSoundCue } from '@/audio/useSoundCue'

// Plays every cue through the hook, as the screens do.
function EveryCue() {
  const play = useSoundCue()
  for (const cue of Object.keys(CUES) as SoundCue[]) play(cue)
  return null
}

function playAll(gameSounds: boolean) {
  const played = vi.spyOn(sounds, 'play').mockImplementation(() => {})
  const value = {
    settings: { ...DEFAULT_SETTINGS, gameSounds },
    updateSettings: () => {},
    resetSettings: () => {},
    isPanelOpen: false,
    setPanelOpen: () => {},
  }
  renderToStaticMarkup(
    <AccessibilityContext.Provider value={value}>
      <EveryCue />
    </AccessibilityContext.Provider>,
  )
  return played.mock.calls.map(([cue]) => cue)
}

afterEach(() => vi.restoreAllMocks())

describe('"Game sounds" in Accessibility', () => {
  it('On: every cue reaches the player (die, category landings, answers, Kit, end)', () => {
    expect(playAll(true)).toEqual(Object.keys(CUES))
  })

  it('Off: no cue at all, the new ones included', () => {
    expect(playAll(false)).toEqual([])
  })
})
