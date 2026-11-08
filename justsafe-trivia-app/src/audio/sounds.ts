// Game sounds: short cues for what happens in the game (the die, an answer, a reward,
// the end). An extra layer, like reading aloud: every event is also seen and written, so
// nothing depends on sound. Independent from the game engine: screens play a cue when
// they show the event.
//
// One shared player guarantees one cue at a time. The provider is the only platform part:
// the generated cues (cues.ts) could be replaced by recorded sounds (one file per cue
// name) without touching screens.
import { cueLayers, VARIED, type Layer, type SoundCue } from '@/audio/cues'

export type { SoundCue } from '@/audio/cues'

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

// --- Web Audio ---------------------------------------------------------------------------

const VOLUME = 0.22

type AudioContextClass = typeof AudioContext

function audioContextClass(): AudioContextClass | undefined {
  if (typeof window === 'undefined') return undefined
  // Older Safari only has the prefixed name.
  const w = window as { AudioContext?: AudioContextClass; webkitAudioContext?: AudioContextClass }
  return w.AudioContext ?? w.webkitAudioContext
}

// Filtered noise keeps only the part of its energy inside the filter: a narrow band keeps
// little. Raised by about that much, so the layers' levels mean the same for every filter.
function noiseGain(filter: BiquadFilterType, frequency: number, q: number, sampleRate: number) {
  const nyquist = sampleRate / 2
  const band = filter === 'bandpass' ? frequency / q : filter === 'lowpass' ? frequency : nyquist
  return Math.min(8, Math.max(1, Math.sqrt(nyquist / band) / 2.5))
}

// A die never sounds twice the same: pitch, level and timing move a little.
const jitter = (value: number, amount: number) => value * (1 + (Math.random() * 2 - 1) * amount)
const varied = (layers: Layer[]) =>
  layers.map((l) => ({
    ...l,
    at: Math.max(0, l.at + (l.at > 0 ? (Math.random() * 2 - 1) * 0.008 : 0)),
    frequency: jitter(l.frequency, 0.05),
    ...(l.to ? { to: jitter(l.to, 0.05) } : {}),
    level: jitter(l.level ?? 1, 0.12),
  }))

export function createWebAudioProvider() {
  let context: AudioContext | null = null
  let output: AudioNode | null = null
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

  // Everything goes through one gentle compressor: many layers at once never clip.
  const out = (ctx: AudioContext) => {
    if (output) return output
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -12
    compressor.ratio.value = 4
    compressor.connect(ctx.destination)
    output = compressor
    return output
  }

  // The layer's sound source, and the node its volume is taken from.
  const source = (ctx: AudioContext, layer: Layer, start: number): [AudioScheduledSourceNode, AudioNode, number] => {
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
      return [buffer, filter, noiseGain(layer.noise, layer.frequency, layer.q ?? 1, ctx.sampleRate)]
    }
    const oscillator = ctx.createOscillator()
    oscillator.type = layer.wave ?? 'sine'
    glide(oscillator.frequency)
    return [oscillator, oscillator, 1]
  }

  const stop = () => {
    for (const node of playing) {
      try {
        node.stop()
      } catch {
        // Already stopped.
      }
    }
    playing = []
  }

  // Plays these layers now (a cue, or a Sound lab variant).
  const playLayers = (layers: Layer[]) => {
    const ctx = context
    if (!ctx) return
    try {
      const begin = ctx.currentTime + 0.01
      playing = layers.map((layer) => {
        const start = begin + layer.at
        const [node, from, gain] = source(ctx, layer, start)
        const volume = ctx.createGain()
        // A rise, then an exponential fall (as a struck or plucked thing): nothing clicks.
        const peak = VOLUME * (layer.level ?? 1) * gain
        const attack = Math.min(layer.attack ?? 0.012, layer.length / 2)
        volume.gain.setValueAtTime(0.0001, start)
        volume.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + attack)
        volume.gain.exponentialRampToValueAtTime(0.0001, start + layer.length)
        from.connect(volume).connect(out(ctx))
        node.start(start)
        node.stop(start + layer.length + 0.02)
        return node
      })
    } catch {
      playing = []
    }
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

    play(cue: SoundCue) {
      const layers = cueLayers(cue)
      playLayers(VARIED(cue) ? varied(layers) : layers)
    },

    // Development only (Sound lab): one variant on its own.
    preview(layers: Layer[]) {
      stop()
      playLayers(layers)
    },

    stop,
  }
}

const webAudio = createWebAudioProvider()

// The app-wide player.
export const sounds = createSoundPlayer(webAudio)

// The Sound lab plays a variant on its own (after the same unlock as the game).
export const previewSound = (layers: Layer[]) => {
  if (webAudio.isUnlocked()) webAudio.preview(layers)
}

// The first press or key anywhere unlocks sound (browsers' autoplay rule). Afterwards the
// listeners stay cheap: unlocking again only resumes a context the browser suspended.
export function unlockSoundsOnInteraction(target: Pick<Window, 'addEventListener'> = window) {
  const unlock = () => sounds.unlock()
  target.addEventListener('pointerdown', unlock, { capture: true, passive: true })
  target.addEventListener('keydown', unlock, { capture: true })
}
