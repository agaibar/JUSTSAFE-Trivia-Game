import { describe, expect, it } from 'vitest'
import {
  createSoundPlayer,
  CUES,
  cueLength,
  landingCue,
  REPEAT_WINDOW_MS,
  type SoundCue,
  type SoundProvider,
} from '@/audio/sounds'

function fakeProvider(supported = true) {
  let unlocked = false
  const provider: SoundProvider & { played: SoundCue[]; stops: number } = {
    played: [],
    stops: 0,
    isSupported: () => supported,
    unlock: () => void (unlocked = true),
    isUnlocked: () => unlocked,
    play: (cue) => void provider.played.push(cue),
    stop: () => void provider.stops++,
  }
  return provider
}

describe('game sounds', () => {
  it('stay silent until the person has interacted with the page', () => {
    const provider = fakeProvider()
    const player = createSoundPlayer(provider)
    player.play('correct')
    expect(provider.played).toEqual([])
    player.unlock()
    player.play('correct')
    expect(provider.played).toEqual(['correct'])
  })

  it('play one cue at a time: a new cue stops the one still sounding', () => {
    const provider = fakeProvider()
    let now = 0
    const player = createSoundPlayer(provider, () => now)
    player.unlock()
    player.play('roll')
    now += 50
    player.play('land')
    expect(provider.played).toEqual(['roll', 'land'])
    expect(provider.stops).toBe(2)
  })

  it('ignore the same cue seen twice at once (one event)', () => {
    const provider = fakeProvider()
    let now = 0
    const player = createSoundPlayer(provider, () => now)
    player.unlock()
    player.play('reward')
    now += REPEAT_WINDOW_MS - 1
    player.play('reward')
    now += REPEAT_WINDOW_MS
    player.play('reward')
    expect(provider.played).toEqual(['reward', 'reward'])
  })

  it('do nothing where the browser has no audio', () => {
    const provider = fakeProvider(false)
    const player = createSoundPlayer(provider)
    player.unlock()
    player.play('correct')
    expect(provider.played).toEqual([])
  })

  it("are short: under a second, and the answers' cues about half a second", () => {
    for (const cue of Object.keys(CUES) as SoundCue[]) expect(cueLength(cue)).toBeLessThanOrEqual(1)
    for (const cue of ['correct', 'learning', 'timeout', 'reward'] as const) expect(cueLength(cue)).toBeLessThanOrEqual(0.62)
  })

  it("give the die's landing the accent of the category it landed on, and only there", () => {
    expect(landingCue('extreme-weather')).toBe('land-extreme-weather')
    expect(landingCue('disinformation')).toBe('land-disinformation')
    // "Choose" (no category): the landing alone.
    expect(landingCue(undefined)).toBe('land')
    // Every landing starts with the same thud, then its own accent.
    for (const id of ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'] as const) {
      const cue = CUES[landingCue(id)]
      expect(cue.slice(0, CUES.land.length)).toEqual(CUES.land)
      expect(cue.length).toBeGreaterThan(CUES.land.length)
    }
  })

  it('mark the whole Kit with its own, fuller sound than a piece', () => {
    expect(CUES.kitComplete).not.toEqual(CUES.pieceComplete)
    expect(cueLength('kitComplete')).toBeGreaterThan(cueLength('pieceComplete'))
  })
})
