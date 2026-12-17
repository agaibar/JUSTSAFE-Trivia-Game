import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  loadSettings,
  parseSettings,
  saveSettings,
  SPEECH_RATE_STEPS,
  TEXT_SIZE_STEPS,
} from '@/accessibility/settings'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('accessibility settings persistence', () => {
  it('defaults to standard text, no high contrast, automatic reading off, sounds and automatic continue on', () => {
    expect(loadSettings(memoryStorage())).toEqual({
      textSize: 'standard',
      highContrast: false,
      autoReadQuestions: false,
      speechRate: 'normal',
      gameSounds: true,
      autoContinue: true,
      rollAutoContinue: true,
      simpleControls: false,
    })
  })

  it('controls for values: sliders by default; buttons kept; saved before it, or invalid: sliders', () => {
    expect(parseSettings(JSON.stringify({ version: 1, settings: { simpleControls: true } })).simpleControls).toBe(true)
    expect(parseSettings(JSON.stringify({ version: 1, settings: { highContrast: true } })).simpleControls).toBe(false)
    expect(parseSettings(JSON.stringify({ version: 1, settings: { simpleControls: 'yes' } })).simpleControls).toBe(false)
  })

  it('settings saved before the sound and continue options keep theirs and get the defaults', () => {
    const raw = JSON.stringify({ version: 1, settings: { highContrast: true, speechRate: 'slow' } })
    expect(parseSettings(raw)).toEqual({ ...DEFAULT_SETTINGS, highContrast: true, speechRate: 'slow' })
    const off = JSON.stringify({ version: 1, settings: { gameSounds: false, autoContinue: false, rollAutoContinue: false } })
    expect(parseSettings(off)).toMatchObject({ gameSounds: false, autoContinue: false, rollAutoContinue: false })
    expect(parseSettings(JSON.stringify({ version: 1, settings: { gameSounds: 'loud' } })).gameSounds).toBe(true)
  })

  it('round-trips saved settings', () => {
    const storage = memoryStorage()
    const settings = { ...DEFAULT_SETTINGS, textSize: 'extra-large' as const, highContrast: true }
    saveSettings(settings, storage)
    expect(loadSettings(storage)).toEqual(settings)
  })

  it('keeps every reading speed and text size the player chooses', () => {
    for (const speechRate of SPEECH_RATE_STEPS) {
      for (const textSize of TEXT_SIZE_STEPS) {
        const storage = memoryStorage()
        saveSettings({ ...DEFAULT_SETTINGS, speechRate, textSize }, storage)
        expect(loadSettings(storage)).toMatchObject({ speechRate, textSize })
      }
    }
  })

  it('keeps the earlier slow speed as the slowest one', () => {
    const raw = JSON.stringify({ version: 1, settings: { speechRate: 'slower' } })
    expect(parseSettings(raw).speechRate).toBe('slow')
  })

  it('falls back to defaults for corrupt data or another version', () => {
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings(JSON.stringify({ version: 99, settings: { highContrast: true } }))).toEqual(
      DEFAULT_SETTINGS,
    )
  })

  it('replaces only the invalid fields', () => {
    const raw = JSON.stringify({ version: 1, settings: { textSize: 'huge', highContrast: true } })
    expect(parseSettings(raw)).toEqual({ ...DEFAULT_SETTINGS, highContrast: true })
  })

  it('keeps working when storage throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS)
    expect(() => saveSettings(DEFAULT_SETTINGS, broken)).not.toThrow()
  })
})
