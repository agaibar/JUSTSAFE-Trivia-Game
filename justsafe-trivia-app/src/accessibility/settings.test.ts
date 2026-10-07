import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, loadSettings, parseSettings, saveSettings } from '@/accessibility/settings'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('accessibility settings persistence', () => {
  it('defaults to standard text, no high contrast and automatic reading off', () => {
    expect(loadSettings(memoryStorage())).toEqual({
      textSize: 'standard',
      highContrast: false,
      autoReadQuestions: false,
      speechRate: 'normal',
    })
  })

  it('round-trips saved settings', () => {
    const storage = memoryStorage()
    const settings = { ...DEFAULT_SETTINGS, textSize: 'extra-large' as const, highContrast: true }
    saveSettings(settings, storage)
    expect(loadSettings(storage)).toEqual(settings)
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
