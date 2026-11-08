import { describe, expect, it } from 'vitest'
import { createSoundPlayer, CUES, REPEAT_WINDOW_MS, type SoundCue, type SoundProvider } from '@/audio/sounds'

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

  it('are short: every cue ends within about half a second', () => {
    for (const notes of Object.values(CUES)) {
      const end = Math.max(...notes.map((n) => n.at + n.length))
      expect(end).toBeLessThanOrEqual(0.62)
    }
  })
})
