// Game sounds: short cues for what happens in the game (the die, an answer, a reward,
// the end). An extra layer, like reading aloud: every event is also seen and written, so
// nothing depends on sound. Independent from the game engine: screens play a cue when
// they show the event.
//
// One shared player guarantees one cue at a time. The provider is the only platform part:
// the generated cues below could be replaced by recorded sounds (one file per cue name)
// without touching screens.
import type { CategoryId } from '@/types/question'

export type SoundCue =
  | 'roll'
  // The die's landing; with a category's accent when it lands on one.
  | 'land'
  | `land-${CategoryId}`
  | 'correct'
  | 'learning'
  | 'timeout'
  | 'reward'
  | 'pieceComplete'
  // The whole Resilience Kit (the end of a Trivia game).
  | 'kitComplete'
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

// A cue is a few layers, each starting `at` seconds after the cue starts and lasting
// `length`: a tone (an oscillator, optionally gliding to `to` Hz), or filtered noise (the
// die's knocks and thuds, wind). `attack` is how fast it rises (s); `level` is relative.
type Tone = {
  at: number
  length: number
  frequency: number
  to?: number
  wave?: OscillatorType
  level?: number
  attack?: number
}
type Noise = Omit<Tone, 'wave'> & { noise: BiquadFilterType; q?: number }
type Layer = Tone | Noise

// One knock of the die on the table: a short click of noise and its small wooden body.
const knock = (at: number, level: number, pitch: number): Layer[] => [
  { at, length: 0.035, noise: 'bandpass', frequency: 2400, q: 1.4, level, attack: 0.002 },
  { at, length: 0.06, frequency: pitch, to: pitch * 0.7, wave: 'triangle', level: level * 0.55, attack: 0.003 },
]

// The die landing: a low thud and one small bounce. Every landing starts with it.
const THUD: Layer[] = [
  { at: 0, length: 0.17, frequency: 150, to: 55, level: 1.3, attack: 0.005 },
  { at: 0, length: 0.06, noise: 'lowpass', frequency: 1100, level: 1.1, attack: 0.003 },
  ...knock(0.11, 0.45, 260),
]

// After the thud, the small accent of the category the die landed on: short and soft,
// never a cartoon. Only there: not each time a category is shown.
const ACCENT_AT = 0.22
const CATEGORY_ACCENTS: Record<CategoryId, Layer[]> = {
  // A gust of wind.
  'extreme-weather': [
    { at: ACCENT_AT, length: 0.7, noise: 'bandpass', frequency: 380, to: 1100, q: 0.9, level: 1.2, attack: 0.28 },
  ],
  // Bubbles rising (water, air, the lab).
  'climate-science': [
    { at: ACCENT_AT, length: 0.09, frequency: 330, to: 880, level: 0.9 },
    { at: ACCENT_AT + 0.12, length: 0.08, frequency: 440, to: 1100, level: 0.7 },
    { at: ACCENT_AT + 0.23, length: 0.07, frequency: 600, to: 1400, level: 0.5 },
  ],
  // Two warm tones in balance, together.
  'climate-justice': [
    { at: ACCENT_AT, length: 0.5, frequency: 294, wave: 'triangle', level: 0.8, attack: 0.03 },
    { at: ACCENT_AT, length: 0.5, frequency: 440, wave: 'triangle', level: 0.6, attack: 0.03 },
  ],
  // A ping and its echo: checking, looking closer.
  disinformation: [
    { at: ACCENT_AT, length: 0.26, frequency: 1175, to: 1110, level: 0.6, attack: 0.005 },
    { at: ACCENT_AT + 0.24, length: 0.2, frequency: 1175, to: 1110, level: 0.25, attack: 0.005 },
  ],
}

const landings = Object.fromEntries(
  Object.entries(CATEGORY_ACCENTS).map(([id, accent]) => [`land-${id}`, [...THUD, ...accent]]),
) as Record<`land-${CategoryId}`, Layer[]>

// Short and quiet on purpose: under a second, and the answers' cues about half a second
// (under speech and screen readers). A wrong answer is a learning moment: a soft falling
// pair, never a buzzer.
export const CUES: Record<SoundCue, Layer[]> = {
  // The die tumbling: knocks coming closer together and softer (the landing follows).
  roll: [0, 0.09, 0.17, 0.27, 0.35, 0.45, 0.52, 0.6, 0.67, 0.76, 0.82].flatMap((at, i) =>
    knock(at, 1 - i * 0.06, [230, 300, 260, 340, 210, 280][i % 6]),
  ),
  land: THUD,
  ...landings,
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
  // The whole Kit: a rising call, then a held bright chord with a little sparkle; fuller
  // than a piece, still about a second.
  kitComplete: [
    ...[392, 523, 659].map((frequency, i) => ({ at: i * 0.09, length: 0.12, frequency, wave: 'triangle' as const })),
    ...[523, 659, 784, 1047].map((frequency, i) => ({
      at: 0.29,
      length: 0.7,
      frequency,
      wave: 'triangle' as const,
      level: 0.55 - i * 0.07,
      attack: 0.02,
    })),
    { at: 0.42, length: 0.12, frequency: 2093, level: 0.2 },
    { at: 0.55, length: 0.12, frequency: 2637, level: 0.15 },
  ],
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

// The die's landing, with the accent of the category it landed on ("choose": the thud).
export const landingCue = (categoryId?: CategoryId): SoundCue =>
  categoryId && categoryId in CATEGORY_ACCENTS ? `land-${categoryId}` : 'land'

// When a cue's last layer ends (s).
export const cueLength = (cue: SoundCue) => Math.max(...CUES[cue].map((layer) => layer.at + layer.length))

const VOLUME = 0.22
// Filtered noise keeps only part of its energy: raised to sit with the tones.
const NOISE_GAIN = 3

type AudioContextClass = typeof AudioContext

function audioContextClass(): AudioContextClass | undefined {
  if (typeof window === 'undefined') return undefined
  // Older Safari only has the prefixed name.
  const w = window as { AudioContext?: AudioContextClass; webkitAudioContext?: AudioContextClass }
  return w.AudioContext ?? w.webkitAudioContext
}

export function createWebAudioProvider(): SoundProvider {
  let context: AudioContext | null = null
  let noise: AudioBuffer | null = null
  let playing: AudioScheduledSourceNode[] = []

  // Half a second of white noise, made once: every noise layer plays it, filtered.
  const noiseBuffer = (ctx: AudioContext) => {
    if (noise) return noise
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return noise
  }

  // The layer's sound source, and the node its volume is taken from.
  const source = (ctx: AudioContext, layer: Layer, start: number): [AudioScheduledSourceNode, AudioNode] => {
    const glide = (param: AudioParam) => {
      param.setValueAtTime(layer.frequency, start)
      if (layer.to) param.exponentialRampToValueAtTime(layer.to, start + layer.length)
    }
    if ('noise' in layer) {
      const buffer = ctx.createBufferSource()
      buffer.buffer = noiseBuffer(ctx)
      buffer.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = layer.noise
      filter.Q.value = layer.q ?? 1
      glide(filter.frequency)
      buffer.connect(filter)
      return [buffer, filter]
    }
    const oscillator = ctx.createOscillator()
    oscillator.type = layer.wave ?? 'sine'
    glide(oscillator.frequency)
    return [oscillator, oscillator]
  }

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
        const begin = ctx.currentTime + 0.01
        playing = CUES[cue].map((layer) => {
          const start = begin + layer.at
          const [node, out] = source(ctx, layer, start)
          const gain = ctx.createGain()
          // A rise and a fall, so nothing clicks.
          const peak = VOLUME * (layer.level ?? 1) * ('noise' in layer ? NOISE_GAIN : 1)
          gain.gain.setValueAtTime(0.0001, start)
          gain.gain.exponentialRampToValueAtTime(peak, start + (layer.attack ?? 0.012))
          gain.gain.exponentialRampToValueAtTime(0.0001, start + layer.length)
          out.connect(gain).connect(ctx.destination)
          node.start(start)
          node.stop(start + layer.length + 0.02)
          return node
        })
      } catch {
        playing = []
      }
    },

    stop() {
      for (const node of playing) {
        try {
          node.stop()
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
