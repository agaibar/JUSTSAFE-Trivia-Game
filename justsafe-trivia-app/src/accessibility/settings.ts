// Accessibility preferences: how the player perceives and uses the app.
// Independent from game/session state and persisted on this device only.

export type TextSize = 'standard' | 'large' | 'extra-large'
export type SpeechRate = 'slower' | 'normal'

export interface AccessibilitySettings {
  textSize: TextSize
  highContrast: boolean
  // Speech settings are stored now; their controls arrive with the speech layer.
  autoReadQuestions: boolean
  speechRate: SpeechRate
}

// Automatic reading stays off: screen-reader users must not get a second voice.
export const DEFAULT_SETTINGS: AccessibilitySettings = {
  textSize: 'standard',
  highContrast: false,
  autoReadQuestions: false,
  speechRate: 'normal',
}

const STORAGE_KEY = 'justsafe.accessibility'
const STORAGE_VERSION = 1

const TEXT_SIZES: readonly TextSize[] = ['standard', 'large', 'extra-large']
const SPEECH_RATES: readonly SpeechRate[] = ['slower', 'normal']

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function getStorage(): StorageLike | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined // Access can throw (privacy mode, blocked site data).
  }
}

function pick<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

// Each field is validated on its own, so one bad value never resets the rest.
export function parseSettings(raw: string | null): AccessibilitySettings {
  if (!raw) return DEFAULT_SETTINGS
  try {
    const stored = JSON.parse(raw) as { version?: unknown; settings?: Record<string, unknown> }
    if (stored.version !== STORAGE_VERSION || typeof stored.settings !== 'object' || !stored.settings) {
      return DEFAULT_SETTINGS
    }
    const s = stored.settings
    return {
      textSize: pick(s.textSize, TEXT_SIZES, DEFAULT_SETTINGS.textSize),
      highContrast: pick(s.highContrast, [true, false], DEFAULT_SETTINGS.highContrast),
      autoReadQuestions: pick(s.autoReadQuestions, [true, false], DEFAULT_SETTINGS.autoReadQuestions),
      speechRate: pick(s.speechRate, SPEECH_RATES, DEFAULT_SETTINGS.speechRate),
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function loadSettings(storage = getStorage()): AccessibilitySettings {
  try {
    return parseSettings(storage?.getItem(STORAGE_KEY) ?? null)
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: AccessibilitySettings, storage = getStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, settings }))
  } catch {
    // Settings still apply for this visit; they just won't be remembered.
  }
}

// Visual settings live on <html> so CSS tokens can respond to them.
export function applyToDocument(settings: AccessibilitySettings, root = document.documentElement) {
  root.dataset.textSize = settings.textSize
  root.dataset.contrast = settings.highContrast ? 'high' : 'standard'
}
