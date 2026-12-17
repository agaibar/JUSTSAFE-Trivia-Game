// Accessibility preferences: how the player perceives and uses the app.
// Independent from game/session state and persisted on this device only.

export type TextSize = 'standard' | 'large' | 'extra-large'
// Reading speeds (rates in speech.ts: 0.75×, 1×, 1.25×, 1.5×), slowest first.
export type SpeechRate = 'slow' | 'normal' | 'fast' | 'faster'

export interface AccessibilitySettings {
  textSize: TextSize
  highContrast: boolean
  autoReadQuestions: boolean
  speechRate: SpeechRate
  // Short sounds for game events (die, answer, reward, results). Never the only cue.
  gameSounds: boolean
  // After an answer's explanation, the next step comes on its own (Single Player, One
  // device; see useFeedbackAutoAdvance). Several devices follow the room instead.
  autoContinue: boolean
  // After the die lands on a category, the question opens on its own after a short
  // countdown (ROLL_AUTO_CONTINUE_SECONDS; every mode, on the device whose turn it is). Its
  // own setting (2026-12-17): never the answers' one, which gives time to read explanations.
  rollAutoContinue: boolean
  // Settings with a scale of values (text size, voice speed, time per question...) shown
  // as one button per value instead of a slider (StepSlider): one press, nothing to drag.
  simpleControls: boolean
}

// Automatic reading stays off: screen-reader users must not get a second voice.
export const DEFAULT_SETTINGS: AccessibilitySettings = {
  textSize: 'standard',
  highContrast: false,
  autoReadQuestions: false,
  speechRate: 'normal',
  gameSounds: true,
  autoContinue: true,
  rollAutoContinue: true,
  simpleControls: false,
}

const STORAGE_KEY = 'justsafe.accessibility'
const STORAGE_VERSION = 1

const TEXT_SIZES: readonly TextSize[] = ['standard', 'large', 'extra-large']
export const SPEECH_RATE_STEPS: readonly SpeechRate[] = ['slow', 'normal', 'fast', 'faster']
export const TEXT_SIZE_STEPS = TEXT_SIZES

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
      // 'slower' (0.5×) was the earlier slow speed: kept as the slowest one now.
      speechRate: pick(s.speechRate === 'slower' ? 'slow' : s.speechRate, SPEECH_RATE_STEPS, DEFAULT_SETTINGS.speechRate),
      // Added later in the same version: settings saved before them get the defaults.
      gameSounds: pick(s.gameSounds, [true, false], DEFAULT_SETTINGS.gameSounds),
      autoContinue: pick(s.autoContinue, [true, false], DEFAULT_SETTINGS.autoContinue),
      rollAutoContinue: pick(s.rollAutoContinue, [true, false], DEFAULT_SETTINGS.rollAutoContinue),
      simpleControls: pick(s.simpleControls, [true, false], DEFAULT_SETTINGS.simpleControls),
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
