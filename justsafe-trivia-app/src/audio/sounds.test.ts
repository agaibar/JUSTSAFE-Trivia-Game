import { describe, expect, it } from 'vitest'
import {
  afterCue,
  ALL_CUES,
  chooseVariants,
  cueLayers,
  cueLength,
  currentVariants,
  DEFAULT_VARIANTS,
  DRAW_STEPS,
  landingCue,
  LANDING_GAP,
  VARIANT_GROUPS,
  type VariantGroup,
} from '@/audio/cues'
import { createSoundPlayer, REPEAT_WINDOW_MS, type SoundCue, type SoundProvider } from '@/audio/sounds'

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

  it("are short: under a second (the complete Kit's celebration about 1.5 s), the answers' about half a second", () => {
    const limit = (cue: SoundCue) => (cue === 'kitComplete' ? 1.6 : cue.startsWith('land') ? 1.15 : 1.05)
    for (const cue of ALL_CUES) expect(cueLength(cue), cue).toBeLessThanOrEqual(limit(cue))
    for (const cue of ['correct', 'learning', 'timeout', 'reward'] as const) expect(cueLength(cue)).toBeLessThanOrEqual(0.62)
    // A category picked on the Choose screen: its accent, very short.
    for (const id of ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'] as const) {
      expect(cueLength(`pick-${id}`)).toBeLessThanOrEqual(0.35)
      expect(cueLayers(`pick-${id}`).length).toBeGreaterThan(0)
    }
  })

  it("give the die's landing the accent of the category it landed on; Choose has its own", () => {
    expect(landingCue('extreme-weather')).toBe('land-extreme-weather')
    expect(landingCue('disinformation')).toBe('land-disinformation')
    expect(landingCue(undefined)).toBe('landChoose')
    // Every landing starts with the same knock, then its own accent.
    const land = cueLayers('land')
    for (const cue of [...(['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'] as const).map(landingCue), 'landChoose' as const]) {
      const layers = cueLayers(cue)
      expect(layers.slice(0, land.length)).toEqual(land)
      expect(layers.length).toBeGreaterThan(land.length)
    }
  })

  it("give the Kit's own piece (the final question) its own short sound, unlike a category piece's", () => {
    expect(cueLayers('kitPiece')).not.toEqual(cueLayers('pieceComplete'))
    expect(cueLength('kitPiece')).toBeLessThanOrEqual(0.62)
  })

  it('give entering the final question its own short anticipation, unlike the turn chime', () => {
    expect(cueLayers('finalQuestion')).not.toEqual(cueLayers('yourTurn'))
    expect(cueLength('finalQuestion')).toBeLessThanOrEqual(1.05)
  })

  it('separate the landing and its accent by a short silence, on every landing', () => {
    const land = cueLayers('land')
    const landEnd = Math.max(...land.map((l) => l.at + l.length))
    for (const cue of [...(['climate-science', 'extreme-weather', 'climate-justice', 'disinformation'] as const).map(landingCue), 'landChoose' as const]) {
      const accentStart = Math.min(...cueLayers(cue).slice(land.length).map((l) => l.at))
      expect(accentStart - landEnd, cue).toBeCloseTo(LANDING_GAP)
      expect(LANDING_GAP).toBeGreaterThanOrEqual(0.2)
    }
  })

  it("give the start's draw rising steps that fit between the names' moves, and a close", () => {
    const steps = DRAW_STEPS.map((step) => `drawStep${step}` as const)
    expect(steps).toHaveLength(5)
    // Each step ends before the next move of the names (the moves are 620–800 ms apart).
    for (const cue of steps) expect(cueLength(cue), cue).toBeLessThanOrEqual(0.5)
    // The pitch climbs at every step: it builds.
    const pitch = (cue: SoundCue) => Math.min(...cueLayers(cue).filter((l) => !('noise' in l)).map((l) => l.frequency))
    const pitches = steps.map(pitch)
    expect(pitches).toEqual([...pitches].sort((a, b) => a - b))
    expect(new Set(pitches).size).toBe(steps.length)
    // The order shown closes it: a chord (several notes at once), short.
    expect(cueLayers('drawSettle').filter((l) => l.at === 0).length).toBeGreaterThanOrEqual(3)
    expect(cueLength('drawSettle')).toBeLessThanOrEqual(0.62)
  })

  it("give the race start short pips, the last one higher, never like the question's time-up", () => {
    for (const cue of ['countdown', 'countdownLast'] as const) {
      expect(cueLength(cue), cue).toBeLessThanOrEqual(0.2)
      expect(cueLayers(cue)).not.toEqual(cueLayers('timeout'))
    }
    expect(cueLayers('countdownLast')[0].frequency).toBeGreaterThan(cueLayers('countdown')[0].frequency)
  })

  it('mark the whole Kit with its own, fuller and longer sound than a piece', () => {
    expect(cueLayers('kitComplete')).not.toEqual(cueLayers('pieceComplete'))
    expect(cueLength('kitComplete')).toBeGreaterThan(cueLength('pieceComplete') + 0.5)
  })

  it('a reading after a cue waits for its end', () => {
    expect(afterCue('correct')).toBe(Math.round(cueLength('correct') * 1000) + 150)
  })
})

describe('sound variants (compared in the Sound lab)', () => {
  it('offer 6 to 8 die rolls and landings (one with no landing sound), and alternatives for two accents', () => {
    expect(Object.keys(VARIANT_GROUPS.roll).length).toBeGreaterThanOrEqual(6)
    expect(Object.keys(VARIANT_GROUPS.roll).length).toBeLessThanOrEqual(8)
    expect(Object.keys(VARIANT_GROUPS.land).length).toBeGreaterThanOrEqual(6)
    expect(VARIANT_GROUPS.land.none).toEqual([])
    expect(Object.keys(VARIANT_GROUPS['climate-justice']).length).toBeGreaterThanOrEqual(3)
    expect(Object.keys(VARIANT_GROUPS['climate-science']).length).toBeGreaterThanOrEqual(3)
    // The die's knocks are physical: filtered noise ringing, no electronic tone.
    for (const name of Object.keys(VARIANT_GROUPS.roll).filter((n) => n !== 'classic')) {
      expect(VARIANT_GROUPS.roll[name].every((l) => 'noise' in l), name).toBe(true)
    }
  })

  it("the game's defaults are the product owner's choices", () => {
    expect(DEFAULT_VARIANTS).toEqual({
      roll: 'felt',
      land: 'felt',
      'climate-justice': 'gavel',
      'climate-science': 'bubbles',
      'extreme-weather': 'wind',
      disinformation: 'ping',
      kitComplete: 'fanfare',
    })
  })

  it('every default exists, and a variant tried in the game replaces only its own cue', () => {
    for (const group of Object.keys(DEFAULT_VARIANTS) as VariantGroup[]) {
      expect(Object.keys(VARIANT_GROUPS[group])).toContain(DEFAULT_VARIANTS[group])
    }
    const before = cueLayers('land-climate-justice')
    chooseVariants({ land: 'none' })
    // No landing sound: the accent alone, from the start.
    expect(cueLayers('land').length).toBe(0)
    expect(cueLayers('land-climate-justice')[0].at).toBe(0)
    chooseVariants({ land: DEFAULT_VARIANTS.land })
    expect(cueLayers('land-climate-justice')).toEqual(before)
    expect(currentVariants()).toEqual(DEFAULT_VARIANTS)
  })
})
