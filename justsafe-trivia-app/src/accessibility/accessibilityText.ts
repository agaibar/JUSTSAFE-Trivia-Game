// All Accessibility panel wording in one place (interface text: see src/i18n/), so a
// future translation never touches the panel itself.
import type { SpeechRate, TextSize } from '@/accessibility/settings'

export const ACCESSIBILITY_TEXT = {
  title: 'Accessibility',
  description: 'Changes apply straight away and are saved on this device.',
  textSize: 'Text size',
  textSizeHint: 'Makes all text in the game larger.',
  highContrast: 'High contrast',
  highContrastHint: 'Stronger colours and borders for easier reading.',
  simpleControls: 'Controls for values',
  simpleControlsHint:
    'Settings with several values, such as text size, voice speed and time per question, can be a slider or one button per value. Buttons need a single press and nothing to drag.',
  sliders: 'Sliders',
  buttons: 'Buttons',
  soundsAndPace: 'Sounds and pace',
  gameSounds: 'Game sounds',
  gameSoundsHint:
    'Short sounds for the die, your answers, rewards and the end of the game. Everything they mark is also shown on screen.',
  autoContinue: 'Continue automatically after answers',
  rollAutoContinue: 'Continue automatically after the die',
  resetHint: 'Restores all accessibility settings to their defaults.',
  reset: 'Reset accessibility settings',
  resetDone: 'Accessibility settings are back to their defaults.',
  readingAloud: 'Reading aloud',
  autoRead: 'Read questions automatically',
  autoReadHint:
    'Reads each new question and its answers aloud; after you confirm an answer, the result, what to learn and your Resilience Kit; and at the end, your round result. If you use a screen reader (such as NVDA, VoiceOver or TalkBack), keep this off.',
  voiceSpeed: 'Voice speed',
  voiceSpeedHint: 'How fast questions and feedback are read aloud.',
  tryReading: 'Try reading',
  stopReading: 'Stop',
  readingUnavailable: 'Read-aloud is not available in this browser.',
  off: 'Off',
  on: 'On',
} as const

export const rollAutoContinueHint = (seconds: number) =>
  `When the die lands on a category, the question opens by itself after ${seconds} seconds. You can always continue sooner. Choosing a category is never timed.`

export const autoContinueHint = (seconds: number) =>
  `After the explanation of each answer, the game goes on by itself after ${seconds} seconds (after reading aloud has finished). You can always continue sooner or stay. Games on several devices follow the room.`

export const TEXT_SIZE_LABELS: Record<TextSize, string> = {
  standard: 'Standard',
  large: 'Large',
  'extra-large': 'Extra large',
}

// Rates from speech.ts (rateFor): 0.75×, 1×, 1.25×, 1.5×.
export const SPEECH_RATE_LABELS: Record<SpeechRate, { label: string; mark: string }> = {
  slow: { label: '0.75× Slow', mark: '0.75×' },
  normal: { label: '1× Normal', mark: '1×' },
  fast: { label: '1.25× Fast', mark: '1.25×' },
  faster: { label: '1.5× Faster', mark: '1.5×' },
}

// The sample read by "Try reading".
export const SPEECH_SAMPLE = ['This is how questions are read aloud.', 'Option A: an example answer.']
