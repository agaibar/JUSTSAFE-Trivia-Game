// Game sounds: short cues for what happens in the game (the die, an answer, a reward,
// the end). An extra layer, like reading aloud: every event is also seen and written, so
// nothing depends on sound. Independent from the game engine: screens play a cue when
// they show the event.
//
// One shared player guarantees one cue at a time. The provider is the only platform part:
// the generated cues below could be replaced by recorded sounds without touching screens.

export type SoundCue =
  | 'roll'
  | 'land'
  | 'correct'
  | 'learning'
  | 'timeout'
  | 'reward'
  | 'pieceComplete'
  | 'yourTurn'
  | 'gameComplete'

export interface SoundProvider {
  isSupported(): boolean
  // Browsers only allow sound after the person has interacted with the page: called on
  // the first press or key.
  unlock(): void
  isUnlocked(): boolean
  play(cue: SoundCue): void
  // Stops whatever cue is still sounding.
  stop(): void
}

// The same cue twice within this time is one event seen twice (e.g. a re-render).
export const REPEAT_WINDOW_MS = 120

export function createSoundPlayer(provider: SoundProvider, now: () => number = () => Date.now()) {
  let last: { cue: SoundCue; at: number } | null = null
  return {
    unlock: () => {
      if (provider.isSupported()) provider.unlock()
    },
    // Silent until unlocked: nothing sounds before the person has used the page.
    play(cue: SoundCue) {
      if (!provider.isSupported() || !provider.isUnlocked()) return
      const at = now()
      if (last && last.cue === cue && at - last.at < REPEAT_WINDOW_MS) return
      last = { cue, at }
      provider.stop()
      provider.play(cue)
    },
    stop: () => provider.stop(),
  }
}

export type SoundPlayer = ReturnType<typeof createSoundPlayer>

// --- Generated cues (Web Audio) ---------------------------------------------------------

// One note: when it starts (s, from the cue's start), how long it lasts, its pitch.
type Note = { at: number; length: number; frequency: number; wave?: OscillatorType; level?: number }

// Short and quiet on purpose: at most about half a second, under speech and screen readers.
// A wrong answer is a learning moment: a soft falling pair, never a buzzer.
export const CUES: Record<SoundCue, Note[]> = {
  roll: [0, 0.05, 0.1, 0.15, 0.2].map((at, i) => ({
    at,
    length: 0.035,
    frequency: i % 2 ? 330 : 247,
    wave: 'square' as const,
    level: 0.35,
  })),
  land: [{ at: 0, length: 0.14, frequency: 196, wave: 'triangle' }],
  correct: [
    { at: 0, length: 0.11, frequency: 523 },
    { at: 0.1, length: 0.18, frequency: 784 },
  ],
  learning: [
    { at: 0, length: 0.14, frequency: 392, wave: 'triangle', level: 0.8 },
    { at: 0.13, length: 0.2, frequency: 330, wave: 'triangle', level: 0.8 },
  ],
  timeout: [
    { at: 0, length: 0.09, frequency: 440, wave: 'triangle' },
    { at: 0.16, length: 0.12, frequency: 349, wave: 'triangle' },
  ],
  reward: [659, 880, 1047].map((frequency, i) => ({ at: i * 0.07, length: 0.09, frequency, wave: 'triangle' as const })),
  pieceComplete: [523, 659, 784, 1047].map((frequency, i) => ({
    at: i * 0.08,
    length: i === 3 ? 0.22 : 0.1,
    frequency,
    wave: 'triangle' as const,
  })),
  yourTurn: [
    { at: 0, length: 0.1, frequency: 587 },
    { at: 0.11, length: 0.16, frequency: 880 },
  ],
  gameComplete: [523, 659, 784, 1047].map((frequency, i) => ({
    at: i * 0.1,
    length: i === 3 ? 0.3 : 0.12,
    frequency,
    wave: 'triangle' as const,
  })),
}

const VOLUME = 0.15

type AudioContextClass = typeof AudioContext

function audioContextClass(): AudioContextClass | undefined {
  if (typeof window === 'undefined') return undefined
  // Older Safari only has the prefixed name.
  const w = window as { AudioContext?: AudioContextClass; webkitAudioContext?: AudioContextClass }
  return w.AudioContext ?? w.webkitAudioContext
}

export function createWebAudioProvider(): SoundProvider {
  let context: AudioContext | null = null
  let playing: OscillatorNode[] = []

  return {
    isSupported: () => audioContextClass() !== undefined,

    unlock() {
      try {
        const Context = audioContextClass()
        if (!Context) return
        context ??= new Context()
        if (context.state === 'suspended') void context.resume()
      } catch {
        context = null // Blocked or failed: the game simply stays silent.
      }
    },

    isUnlocked: () => context !== null && context.state === 'running',

    play(cue) {
      const ctx = context
      if (!ctx) return
      try {
        const start = ctx.currentTime + 0.01
        playing = CUES[cue].map(({ at, length, frequency, wave = 'sine', level = 1 }) => {
          const oscillator = ctx.createOscillator()
          const gain = ctx.createGain()
          oscillator.type = wave
          oscillator.frequency.value = frequency
          // A quick rise and fall, so no note clicks.
          const peak = VOLUME * level
          gain.gain.setValueAtTime(0.0001, start + at)
          gain.gain.exponentialRampToValueAtTime(peak, start + at + 0.012)
          gain.gain.exponentialRampToValueAtTime(0.0001, start + at + length)
          oscillator.connect(gain).connect(ctx.destination)
          oscillator.start(start + at)
          oscillator.stop(start + at + length + 0.02)
          return oscillator
        })
      } catch {
        playing = []
      }
    },

    stop() {
      for (const oscillator of playing) {
        try {
          oscillator.stop()
        } catch {
          // Already stopped.
        }
      }
      playing = []
    },
  }
}

// The app-wide player.
export const sounds = createSoundPlayer(createWebAudioProvider())

// The first press or key anywhere unlocks sound (browsers' autoplay rule). Afterwards the
// listeners stay cheap: unlocking again only resumes a context the browser suspended.
export function unlockSoundsOnInteraction(target: Pick<Window, 'addEventListener'> = window) {
  const unlock = () => sounds.unlock()
  target.addEventListener('pointerdown', unlock, { capture: true, passive: true })
  target.addEventListener('keydown', unlock, { capture: true })
}
