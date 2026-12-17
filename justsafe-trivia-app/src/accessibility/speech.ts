// Read-aloud: an accessibility aid on top of semantic HTML, never a replacement for
// screen readers. Independent from the game engine: it only receives text to read.
//
// One shared controller guarantees a single active reading. The provider is the only
// platform-specific part, so a native speech engine could replace the browser one
// (e.g. in a packaged Android/iOS app) without changing the UX.

import { speakable } from '@/accessibility/speechText'

export interface SpeechProvider {
  isSupported(): boolean
  // Reads the chunks in order; calls onEnd once when done or failed.
  speak(chunks: string[], options: { rate: number }, onEnd: () => void): void
  cancel(): void
  // iOS needs speech to start inside a user gesture before later automatic readings.
  prime(): void
}

export interface SpeechState {
  speaking: boolean
  // Which control started the reading (e.g. 'question', 'remember').
  source: string | null
  // Started by automatic reading, not by Listen.
  automatic?: true
}

const IDLE: SpeechState = { speaking: false, source: null }

export function createSpeechController(provider: SpeechProvider) {
  let state: SpeechState = IDLE
  let current = 0 // Identifies the active reading; stale onEnd callbacks are ignored.
  const listeners = new Set<() => void>()
  const resumeListeners = new Set<() => void>()

  const setState = (next: SpeechState) => {
    state = next
    listeners.forEach((listener) => listener())
  }

  return {
    isSupported: () => provider.isSupported(),

    // Always starts from the beginning and cancels whatever was being read.
    speak(source: string, chunks: string[], options: { rate: number; automatic?: boolean }) {
      if (!provider.isSupported() || chunks.length === 0) return
      provider.cancel()
      const id = ++current
      setState({ speaking: true, source, ...(options.automatic ? { automatic: true as const } : {}) })
      provider.speak(chunks, { rate: options.rate }, () => {
        if (id === current) setState(IDLE)
      })
    },

    // Without a source, stops any reading; with one, only that source's reading.
    stop(source?: string) {
      if (!state.speaking || (source && state.source !== source)) return
      current++
      provider.cancel()
      setState(IDLE)
    },

    // A dialog (menu, Accessibility) opened over the screen: stop any reading.
    interrupt() {
      if (!state.speaking) return
      current++
      provider.cancel()
      setState(IDLE)
    },

    // The last dialog closed: tell the current screen once. Whether it reads again is
    // decided by the automatic-reading setting at that moment (see useAutoRead).
    resume() {
      resumeListeners.forEach((listener) => listener())
    },

    onResume(listener: () => void) {
      resumeListeners.add(listener)
      return () => {
        resumeListeners.delete(listener)
      }
    },

    prime: () => provider.prime(),

    // Start/end transitions are what the automatic continue observes (it waits for the
    // learning state's reading, see useFeedbackAutoAdvance).
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type SpeechController = ReturnType<typeof createSpeechController>

// Browser Speech Synthesis. Text is read in short chunks: some engines cut long
// utterances (~15s) or skip their end event, and chunks give natural pauses.
export function createBrowserSpeechProvider(): SpeechProvider {
  const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : undefined)

  return {
    isSupported: () => !!synth() && typeof SpeechSynthesisUtterance !== 'undefined',

    speak(chunks, { rate }, onEnd) {
      const s = synth()
      if (!s) return onEnd()
      const lang = document.documentElement.lang || 'en'
      let finished = false
      const finish = () => {
        if (!finished) {
          finished = true
          onEnd()
        }
      }
      chunks.forEach((text, index) => {
        // Said as written, except the few forms engines misread ("CO2": speakable).
        const utterance = new SpeechSynthesisUtterance(speakable(text))
        utterance.lang = lang
        utterance.rate = rate
        utterance.onerror = finish
        if (index === chunks.length - 1) utterance.onend = finish
        s.speak(utterance)
      })
    },

    // Only when something is queued: some engines drop a speak() that immediately
    // follows a cancel().
    cancel() {
      const s = synth()
      if (s && (s.speaking || s.pending)) s.cancel()
    },

    prime() {
      const s = synth()
      if (s && typeof SpeechSynthesisUtterance !== 'undefined') {
        s.speak(new SpeechSynthesisUtterance(''))
      }
    },
  }
}

// Slower is half speed: smaller differences are barely audible with some voices.
// The reading speeds offered (SpeechSynthesis rates; 1 is the voice's normal speed).
export const SPEECH_RATES = { slow: 0.75, normal: 1, fast: 1.25, faster: 1.5 } as const

// The rate for a reading speed setting: every reading (automatic, Listen, samples) uses it.
export const rateFor = (speechRate: keyof typeof SPEECH_RATES) => SPEECH_RATES[speechRate]

// The app-wide controller.
export const speech = createSpeechController(createBrowserSpeechProvider())
