// The game's sound cues, generated (Web Audio: no files, no dependency). Each cue is a few
// layers; a cue name never changes, so a recorded sound can later replace any of them
// without touching the screens (sounds.ts plays them).
//
// Some cues come in variants to compare (the die's roll and landing, two category
// accents, the complete Kit): the Sound lab (development only, /sound-lab) plays them and
// can try one in the game; DEFAULT_VARIANTS is what the game uses.
import type { CategoryId } from '@/types/question'

export type SoundCue =
  | 'roll'
  // The die's landing: alone, with the accent of the category it landed on, or with the
  // small "an option for you" of a Choose face.
  | 'land'
  | `land-${CategoryId}`
  | 'landChoose'
  // A category's accent, short: selecting it on the Choose screen, and confirming it.
  | `pick-${CategoryId}`
  | 'correct'
  | 'learning'
  | 'timeout'
  | 'reward'
  | 'pieceComplete'
  // The Kit's own piece (the case) landing in its centre: the final question answered right.
  | 'kitPiece'
  // Entering the final question (the final die appears): anticipation.
  | 'finalQuestion'
  // The whole Resilience Kit (the final question answered right), with the celebration.
  | 'kitComplete'
  | 'yourTurn'
  | 'gameComplete'
  // The start of a game with several players (GameStartIntro, 2026-11-30): one short step
  // each time the names change places in the draw, rising and unresolved; the order shown
  // resolves it; then the race start's pips, 3 and 2 alike, 1 a little higher.
  | `drawStep${DrawStep}`
  | 'drawSettle'
  | 'countdown'
  | 'countdownLast'

// The draw's steps, in order: its four shuffles and the glide into the real order.
export type DrawStep = 1 | 2 | 3 | 4 | 5
export const DRAW_STEPS: readonly DrawStep[] = [1, 2, 3, 4, 5]

// A layer starts `at` seconds after the cue starts and lasts `length`: a tone (an
// oscillator, optionally gliding to `to` Hz), or filtered noise (`noise`: the filter;
// a narrow band-pass — high `q` — rings like a small resonating object). `attack` is how
// fast it rises (s), then it fades out exponentially; `level` is relative.
export type Tone = {
  at: number
  length: number
  frequency: number
  to?: number
  wave?: OscillatorType
  level?: number
  attack?: number
}
export type Noise = Omit<Tone, 'wave'> & { noise: BiquadFilterType; q?: number }
export type Layer = Tone | Noise

const shift = (layers: Layer[], by: number) => layers.map((l) => ({ ...l, at: l.at + by }))
const end = (layers: Layer[]) => Math.max(0, ...layers.map((l) => l.at + l.length))

// --- The die: physical knocks ---------------------------------------------------------

// A die is a small hard object: when it hits the table it rings briefly at a few
// resonant frequencies ("modes"), over a short click and the table's low answer.
type DieMaterial = { modes: number[]; q: number; decay: number; click: number; table: number }
const WOOD: DieMaterial = { modes: [780, 1850, 3120], q: 9, decay: 0.08, click: 0.45, table: 0.7 }
const PLASTIC: DieMaterial = { modes: [1520, 3380, 5260], q: 16, decay: 0.055, click: 0.6, table: 0.45 }
const FELT: DieMaterial = { modes: [560, 1260], q: 4, decay: 0.035, click: 0.15, table: 1 }

// One hit. `tilt` moves the modes a little (each hit lands on another face or edge).
function hit(at: number, level: number, material: DieMaterial, tilt = 1): Layer[] {
  return [
    { at, length: 0.012, noise: 'highpass', frequency: 3500, level: level * material.click, attack: 0.001 },
    ...material.modes.map((f, i): Layer => ({
      at,
      length: material.decay * (1 - i * 0.22),
      noise: 'bandpass',
      frequency: f * tilt,
      q: material.q,
      level: level / (1 + i * 0.7),
      attack: 0.001,
    })),
    { at, length: 0.07, noise: 'lowpass', frequency: 240, level: level * material.table, attack: 0.002 },
  ]
}

// A run of hits: times, levels, and the small change of pitch from hit to hit.
const TILTS = [1, 1.08, 0.94, 1.12, 0.97, 1.05, 0.91, 1.1, 1.02, 0.95]
const hits = (times: number[], levels: number[], material: DieMaterial) =>
  times.flatMap((at, i) => hit(at, levels[i] ?? levels.at(-1)!, material, TILTS[i % TILTS.length]))

// The version of the first iteration (kept to compare): triangle-tone knocks.
const knock = (at: number, level: number, pitch: number): Layer[] => [
  { at, length: 0.035, noise: 'bandpass', frequency: 2400, q: 1.4, level, attack: 0.002 },
  { at, length: 0.06, frequency: pitch, to: pitch * 0.7, wave: 'triangle', level: level * 0.55, attack: 0.003 },
]

export const ROLL_VARIANTS: Record<string, Layer[]> = {
  // A wooden die thrown on a table: hits coming closer together and softer.
  'wood-table': hits([0, 0.14, 0.26, 0.36, 0.45, 0.52, 0.58, 0.63, 0.67], [1, 0.85, 0.75, 0.62, 0.5, 0.42, 0.34, 0.27, 0.2], WOOD),
  // Two dice thrown together: two runs, slightly apart, one wooden, one plastic.
  'two-dice': [
    ...hits([0, 0.15, 0.27, 0.37, 0.45, 0.52, 0.58], [0.9, 0.75, 0.6, 0.5, 0.4, 0.3, 0.22], WOOD),
    ...hits([0.05, 0.19, 0.3, 0.4, 0.49, 0.55, 0.61], [0.7, 0.6, 0.5, 0.4, 0.32, 0.25, 0.18], PLASTIC),
  ],
  // Shaken in a cup (a quick, dense rattle), then out on the table.
  'cup-shake': [
    { at: 0, length: 0.42, noise: 'bandpass', frequency: 1900, q: 1.2, level: 0.25, attack: 0.05 },
    ...hits([0.02, 0.07, 0.11, 0.16, 0.2, 0.25, 0.29, 0.34], [0.35, 0.3, 0.38, 0.3, 0.36, 0.28, 0.33, 0.25], PLASTIC),
    ...hits([0.5, 0.64, 0.75, 0.83], [0.95, 0.7, 0.5, 0.3], WOOD),
  ],
  // On a felt mat: soft and muffled.
  felt: hits([0, 0.15, 0.28, 0.39, 0.48, 0.56, 0.62], [1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.22], FELT),
  // A plastic die on a hard table: brighter, crisper.
  'plastic-hard': hits([0, 0.13, 0.24, 0.33, 0.41, 0.48, 0.54, 0.59], [0.9, 0.78, 0.65, 0.55, 0.44, 0.35, 0.27, 0.2], PLASTIC),
  // A playful toss: three big bounces and a short slide.
  'toss-playful': [
    ...hits([0, 0.24, 0.41, 0.52], [1, 0.7, 0.45, 0.3], WOOD),
    { at: 0.56, length: 0.22, noise: 'bandpass', frequency: 900, to: 500, q: 1.5, level: 0.25, attack: 0.02 },
  ],
  // Rolling for a while: a low rumble with small knocks over it.
  'rolling-long': [
    { at: 0, length: 0.85, noise: 'lowpass', frequency: 420, to: 220, level: 0.45, attack: 0.08 },
    ...hits([0.05, 0.2, 0.33, 0.46, 0.57, 0.67, 0.76], [0.55, 0.5, 0.45, 0.4, 0.33, 0.26, 0.2], WOOD),
  ],
  // The first iteration's roll.
  classic: [0, 0.09, 0.17, 0.27, 0.35, 0.45, 0.52, 0.6, 0.67, 0.76, 0.82].flatMap((at, i) =>
    knock(at, 1 - i * 0.06, [230, 300, 260, 340, 210, 280][i % 6]),
  ),
}

export const LAND_VARIANTS: Record<string, Layer[]> = {
  // One dry knock of wood on the table.
  'wood-thud': hit(0, 1.1, { ...WOOD, table: 1.2 }),
  // The knock and one short bounce.
  'thud-bounce': [...hit(0, 1.05, { ...WOOD, table: 1.1 }), ...hit(0.09, 0.35, WOOD, 1.08)],
  // Two small bounces before it settles.
  'double-bounce': [...hit(0, 1, WOOD), ...hit(0.08, 0.45, WOOD, 1.06), ...hit(0.14, 0.2, WOOD, 0.95)],
  // On felt: a soft, muffled landing.
  felt: hit(0, 1.1, { ...FELT, table: 1.3 }),
  // Barely there: a small click.
  'subtle-click': hit(0, 0.4, { ...PLASTIC, table: 0 }),
  // A plastic die on a hard table.
  plastic: [...hit(0, 1, PLASTIC), ...hit(0.07, 0.3, PLASTIC, 1.1)],
  // The first iteration's landing.
  classic: [
    { at: 0, length: 0.17, frequency: 150, to: 55, level: 1.3, attack: 0.005 },
    { at: 0, length: 0.06, noise: 'lowpass', frequency: 1100, level: 1.1, attack: 0.003 },
    ...knock(0.11, 0.45, 260),
  ],
  // No landing sound: the category's accent closes the roll alone.
  none: [],
}

// --- Category accents ------------------------------------------------------------------

// Short and soft, never a cartoon. Only when the die lands on the category (or it is
// picked on the Choose screen): never each time a category is shown.
const ACCENTS: Record<CategoryId, Record<string, Layer[]>> = {
  'extreme-weather': {
    // A gust of wind.
    wind: [{ at: 0, length: 0.7, noise: 'bandpass', frequency: 380, to: 1100, q: 0.9, level: 1.2, attack: 0.28 }],
  },
  disinformation: {
    // A ping and its echo: checking, looking closer.
    ping: [
      { at: 0, length: 0.26, frequency: 1175, to: 1110, level: 0.6, attack: 0.005 },
      { at: 0.24, length: 0.2, frequency: 1175, to: 1110, level: 0.25, attack: 0.005 },
    ],
  },
  'climate-justice': {
    // A soft gavel: two low wooden knocks ("toc-toc"), sober.
    gavel: [
      ...hit(0, 0.9, { modes: [330, 820, 1500], q: 7, decay: 0.12, click: 0.2, table: 1.1 }),
      ...hit(0.17, 0.75, { modes: [330, 820, 1500], q: 7, decay: 0.14, click: 0.2, table: 1 }),
    ],
    // A scale's two pans coming to balance: two bell tones settling on the same note.
    scales: [
      { at: 0, length: 0.55, frequency: 698, to: 660, level: 0.5, attack: 0.004 },
      { at: 0, length: 0.3, frequency: 1820, level: 0.12, attack: 0.004 },
      { at: 0.14, length: 0.55, frequency: 622, to: 660, level: 0.45, attack: 0.004 },
      { at: 0.14, length: 0.3, frequency: 1716, level: 0.1, attack: 0.004 },
    ],
    // Together: a warm chord gathering, note by note.
    together: [262, 330, 392].map((frequency, i) => ({
      at: i * 0.07,
      length: 0.6 - i * 0.07,
      frequency,
      wave: 'triangle' as const,
      level: 0.55,
      attack: 0.03,
    })),
    // One low bell.
    'low-bell': [
      { at: 0, length: 0.75, frequency: 220, level: 0.8, attack: 0.004 },
      { at: 0, length: 0.4, frequency: 607, level: 0.25, attack: 0.004 },
      { at: 0, length: 0.25, frequency: 1188, level: 0.1, attack: 0.004 },
    ],
    // The first iteration's: two warm tones together.
    classic: [
      { at: 0, length: 0.5, frequency: 294, wave: 'triangle', level: 0.8, attack: 0.03 },
      { at: 0, length: 0.5, frequency: 440, wave: 'triangle', level: 0.6, attack: 0.03 },
    ],
  },
  'climate-science': {
    // The atmosphere: a breath of air rising, with a soft clear tone in it.
    atmosphere: [
      { at: 0, length: 0.65, noise: 'bandpass', frequency: 1200, to: 3200, q: 1.6, level: 0.7, attack: 0.22 },
      { at: 0.1, length: 0.5, frequency: 880, to: 990, level: 0.25, attack: 0.15 },
    ],
    // A weather radar: three short pulses of data.
    radar: [0, 0.1, 0.2].map((at, i) => ({ at, length: 0.07, frequency: 1760, level: 0.45 - i * 0.12, attack: 0.003 })),
    // Lab glass: a clear clink.
    'lab-glass': [
      { at: 0, length: 0.45, frequency: 2093, level: 0.35, attack: 0.002 },
      { at: 0, length: 0.3, frequency: 3456, level: 0.18, attack: 0.002 },
      { at: 0, length: 0.18, frequency: 5310, level: 0.08, attack: 0.002 },
    ],
    // A thermometer rising: one slow upward tone.
    thermometer: [{ at: 0, length: 0.5, frequency: 420, to: 880, level: 0.5, attack: 0.08 }],
    // The first iteration's: bubbles rising.
    bubbles: [
      { at: 0, length: 0.09, frequency: 330, to: 880, level: 0.9 },
      { at: 0.12, length: 0.08, frequency: 440, to: 1100, level: 0.7 },
      { at: 0.23, length: 0.07, frequency: 600, to: 1400, level: 0.5 },
    ],
  },
}

// "Choose": an option for you — two rising notes and a sparkle.
const CHOOSE_SPARKLE: Layer[] = [
  { at: 0, length: 0.12, frequency: 784, wave: 'triangle', level: 0.7 },
  { at: 0.08, length: 0.2, frequency: 1175, wave: 'triangle', level: 0.6 },
  { at: 0.17, length: 0.18, frequency: 2349, level: 0.18 },
]

export const KIT_VARIANTS: Record<string, Layer[]> = {
  // A small victory: a rising call, a held bright chord, three sparkles (about 1.4 s).
  fanfare: [
    ...[392, 523, 659].map((frequency, i) => ({ at: i * 0.1, length: 0.13, frequency, wave: 'triangle' as const })),
    { at: 0.3, length: 0.22, frequency: 784, wave: 'triangle', level: 0.9 },
    ...[523, 659, 784, 1047].map((frequency, i) => ({
      at: 0.5,
      length: 0.9,
      frequency,
      wave: 'triangle' as const,
      level: 0.55 - i * 0.07,
      attack: 0.03,
    })),
    ...[2093, 2637, 3136].map((frequency, i) => ({ at: 0.62 + i * 0.13, length: 0.14, frequency, level: 0.16 })),
  ],
  // Bells falling then rising, and the chord.
  'chime-cascade': [
    ...[1568, 1319, 1047, 1319, 1568, 2093].map((frequency, i) => ({ at: i * 0.08, length: 0.2, frequency, level: 0.35 })),
    ...[523, 784, 1047].map((frequency) => ({ at: 0.5, length: 0.8, frequency, wave: 'triangle' as const, level: 0.45, attack: 0.03 })),
  ],
  // The first iteration's: a rising call, a held chord and a little sparkle (about a second).
  'bright-chord': [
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
}

// --- Variants: what the game uses ----------------------------------------------------------

export const VARIANT_GROUPS = {
  roll: ROLL_VARIANTS,
  land: LAND_VARIANTS,
  'climate-justice': ACCENTS['climate-justice'],
  'climate-science': ACCENTS['climate-science'],
  'extreme-weather': ACCENTS['extreme-weather'],
  disinformation: ACCENTS.disinformation,
  kitComplete: KIT_VARIANTS,
} as const

export type VariantGroup = keyof typeof VARIANT_GROUPS
export type VariantChoice = Record<VariantGroup, string>

// Chosen by the product owner with the Sound lab (2026-11-08). Climate Justice's gavel is
// provisional: a recorded wooden courtroom gavel may replace it later (a recorded sound
// replaces a cue by its name, sounds.ts).
export const DEFAULT_VARIANTS: VariantChoice = {
  roll: 'felt',
  land: 'felt',
  'climate-justice': 'gavel',
  'climate-science': 'bubbles',
  'extreme-weather': 'wind',
  disinformation: 'ping',
  kitComplete: 'fanfare',
}

let chosen: VariantChoice = { ...DEFAULT_VARIANTS }

// The Sound lab's "use in game" (development only).
export function chooseVariants(choice: Partial<VariantChoice>) {
  chosen = { ...chosen, ...choice }
}

export const currentVariants = (): VariantChoice => ({ ...chosen })

const variant = (group: VariantGroup) => {
  const options: Record<string, Layer[]> = VARIANT_GROUPS[group]
  return options[chosen[group]] ?? options[DEFAULT_VARIANTS[group]]
}

// A category's accent, as the game plays it after a landing.
const accent = (id: CategoryId) => variant(id)
// The short version for the Choose screen: its first third of a second.
const PICK_LENGTH = 0.35
const pick = (id: CategoryId): Layer[] =>
  accent(id)
    .filter((l) => l.at < PICK_LENGTH)
    .map((l) => {
      const length = Math.min(l.length, PICK_LENGTH - l.at)
      return { ...l, length, attack: Math.min(l.attack ?? 0.012, length / 2) }
    })

// The landing, then a short silence, then the accent (of the category, or of Choose): two
// sounds, never heard as one. With no landing sound, the accent at once.
export const LANDING_GAP = 0.3
const afterLanding = (accentLayers: Layer[]) => {
  const landing = variant('land')
  return [...landing, ...shift(accentLayers, landing.length ? end(landing) + LANDING_GAP : 0)]
}

const FIXED: Partial<Record<SoundCue, Layer[]>> = {
  // Short and quiet on purpose: the answers' cues about half a second (under speech and
  // screen readers). A wrong answer is a learning moment: a soft falling pair, never a
  // buzzer.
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
  // The piece's own rising call, one step higher, with a bright sparkle on top: special,
  // still short (the fanfare comes with the celebration).
  kitPiece: [
    ...[659, 784, 1047, 1319].map((frequency, i) => ({
      at: i * 0.07,
      length: i === 3 ? 0.32 : 0.1,
      frequency,
      wave: 'triangle' as const,
    })),
    { at: 0.21, length: 0.3, frequency: 1568, wave: 'triangle', level: 0.45 },
    { at: 0.3, length: 0.18, frequency: 2637, level: 0.2 },
    { at: 0.38, length: 0.16, frequency: 3136, level: 0.15 },
  ],
  // Something important is about to happen, in a good way: a soft swell of air rising
  // under a climbing call that stops on an open, unresolved note (resolved later by the
  // Kit's own sounds). About a second.
  finalQuestion: [
    { at: 0, length: 0.95, noise: 'bandpass', frequency: 500, to: 2200, q: 1.3, level: 0.3, attack: 0.7 },
    ...[392, 523, 587].map((frequency, i) => ({
      at: 0.12 + i * 0.14,
      length: 0.16,
      frequency,
      wave: 'triangle' as const,
      level: 0.7,
    })),
    { at: 0.54, length: 0.46, frequency: 784, wave: 'triangle', level: 0.6, attack: 0.04 },
    { at: 0.54, length: 0.46, frequency: 1047, level: 0.18, attack: 0.08 },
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
  // The order shown (the draw's close): the open whole-tone climb resolves on a soft major
  // chord, with a little air on top. Warm, not a fanfare: the game has not started yet.
  drawSettle: [
    ...[523, 659, 784].map((frequency) => ({ at: 0, length: 0.55, frequency, wave: 'triangle' as const, level: 0.5 })),
    { at: 0.03, length: 0.45, frequency: 1047, level: 0.18, attack: 0.03 },
  ],
  // The race start (3, 2, 1): short, clean pips, a little bright — never the question's
  // time-up sound (a soft falling pair). The last one a step higher: "now".
  countdown: [
    { at: 0, length: 0.13, frequency: 880, level: 0.6 },
    { at: 0, length: 0.08, frequency: 1760, level: 0.1 },
  ],
  countdownLast: [
    { at: 0, length: 0.18, frequency: 1175, level: 0.65 },
    { at: 0, length: 0.1, frequency: 2350, level: 0.1 },
  ],
}

// One step of the draw: a short rise of air (the names gliding) under a soft tick whose
// pitch climbs by whole tones at each step (G, A, B, C#, D#): it builds, and stays open.
const DRAW_PITCHES: Record<DrawStep, number> = { 1: 392, 2: 440, 3: 494, 4: 554, 5: 622 }
const drawStep = (step: DrawStep): Layer[] => [
  { at: 0, length: 0.4, noise: 'bandpass', frequency: 600 + step * 120, to: 1600 + step * 200, q: 1.4, level: 0.16, attack: 0.18 },
  { at: 0.02, length: 0.16, frequency: DRAW_PITCHES[step], wave: 'triangle', level: 0.5 },
  { at: 0.02, length: 0.1, frequency: DRAW_PITCHES[step] * 2, level: 0.08 },
]

export const CATEGORY_IDS = Object.keys(ACCENTS) as CategoryId[]

export const ALL_CUES: SoundCue[] = [
  'roll',
  'land',
  ...CATEGORY_IDS.map((id) => `land-${id}` as const),
  'landChoose',
  ...CATEGORY_IDS.map((id) => `pick-${id}` as const),
  'correct',
  'learning',
  'timeout',
  'reward',
  'pieceComplete',
  'kitPiece',
  'finalQuestion',
  'kitComplete',
  'yourTurn',
  'gameComplete',
  ...DRAW_STEPS.map((step) => `drawStep${step}` as const),
  'drawSettle',
  'countdown',
  'countdownLast',
]

// The layers of a cue, with the variants in use.
export function cueLayers(cue: SoundCue): Layer[] {
  if (cue === 'roll') return variant('roll')
  if (cue === 'land') return variant('land')
  if (cue === 'landChoose') return afterLanding(CHOOSE_SPARKLE)
  if (cue === 'kitComplete') return variant('kitComplete')
  if (cue.startsWith('land-')) return afterLanding(accent(cue.slice(5) as CategoryId))
  if (cue.startsWith('pick-')) return pick(cue.slice(5) as CategoryId)
  if (cue.startsWith('drawStep')) return drawStep(Number(cue.slice(8)) as DrawStep)
  return FIXED[cue] ?? []
}

// When a cue's last layer ends (s).
export const cueLength = (cue: SoundCue) => end(cueLayers(cue))

// Automatic reading after a cue waits for it to end, and a little more.
export const afterCue = (cue: SoundCue) => Math.round(cueLength(cue) * 1000) + 150

// The die's landing: with the accent of the category it landed on, or Choose's own.
export const landingCue = (categoryId?: CategoryId): SoundCue =>
  categoryId && categoryId in ACCENTS ? `land-${categoryId}` : 'landChoose'

// Cues whose layers vary a little each time (a die never sounds twice the same).
export const VARIED = (cue: SoundCue) => cue === 'roll' || cue === 'land' || cue.startsWith('land')

// The accents of one group's variants (the Sound lab plays a variant on its own).
export const variantLayers = (group: VariantGroup, name: string): Layer[] => {
  const options: Record<string, Layer[]> = VARIANT_GROUPS[group]
  return options[name] ?? []
}
