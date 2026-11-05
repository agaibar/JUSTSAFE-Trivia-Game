// The faces of the 3D die, drawn on canvases (the approved V5.2 die): each face is one
// coloured surface with its world printed over all of it, up to and round the rounded
// edges; the icon and the name in one block in its lower middle; a fine ink line where
// the face meets its neighbours. No panel, no frame, no card.

export const TEXTURE_SIZE = 1024
const SIZE = TEXTURE_SIZE
const CENTRE = SIZE / 2

// What a face shows. `icon` draws the face's icon as SVG markup in a colour.
export type FaceArt = {
  id: string
  name: string
  icon: (colour: string, strokeWidth: number) => string
  // The category's world (absent for "Choose").
  art?: string
}

type Palette = { base: string; soft: string; light: string; surface: string }

// The gold of rewards (the ochre tokens) and its lights, for "Choose".
const GOLD = { light: '#FFF1C2', mid: '#E9B43A', deep: '#B9821A' }
const FALLBACK: Palette = { base: '#3D3542', soft: '#A59BAA', light: '#D6CFD9', surface: '#F1EDF2' }
const FONT = '"Noto Sans Variable", "Noto Sans", system-ui, sans-serif'

// The design tokens (index.css) are the source of the colours.
function token(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function palette(id: string): Palette {
  const v = `--category-${id}`
  return {
    base: token(v, FALLBACK.base),
    soft: token(`${v}-soft`, FALLBACK.soft),
    light: token(`${v}-light`, FALLBACK.light),
    surface: token(`${v}-surface`, FALLBACK.surface),
  }
}

// How each world fills its square face: its telling part in the upper half, its ground
// running down under the name.
const FRAMING: Record<string, { zoom: number; fx: number; fy: number }> = {
  'climate-science': { zoom: 1.5, fx: 0.35, fy: 0.9 },
  'extreme-weather': { zoom: 1.15, fx: 0.6, fy: 0.62 },
  'climate-justice': { zoom: 1.15, fx: 0.5, fy: 0.5 },
  disinformation: { zoom: 1.3, fx: 0.62, fy: 0.45 },
}

// What must stay legible keeps clear of the rounded edge (about 11% of the side).
const FLAT = 0.12 * SIZE
// The ink line round each face. The texture's own edge is where the face meets its
// neighbour, half-way round the rounded edge: drawn there, it joins the neighbour's into
// one fine line along the die's real edges and corners. The face's deep colour runs just
// inside it.
const EDGE = { ink: 8, band: 8 }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

const svgImage = (svg: string) => loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)

function hexA(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`
}

// Draws the image so it covers the square, zoomed in on a point of interest.
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, { zoom = 1, fx = 0.5, fy = 0.5 } = {}) {
  const scale = Math.max(SIZE / img.width, SIZE / img.height) * zoom
  const w = img.width * scale
  const h = img.height * scale
  ctx.drawImage(img, (SIZE - w) * fx, (SIZE - h) * fy, w, h)
}

export async function loadFaceFont() {
  try {
    await document.fonts.load(`850 100px ${FONT}`)
  } catch {
    // The system font draws the names instead.
  }
}

// One face. `highContrast`: flat pale colour, ink icon and name, no art (as the app's
// high contrast).
export async function faceCanvas(face: FaceArt, highContrast: boolean): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const ink = token('--ink', '#2B1433')
  const words = face.name.includes(' ') ? face.name.split(' ') : [face.name]
  const choose = !face.art

  if (highContrast) {
    ctx.fillStyle = choose ? token('--ochre-surface', '#FBF1DC') : palette(face.id).surface
    ctx.fillRect(0, 0, SIZE, SIZE)
    await title(ctx, face, words, { deep: ink, text: ink, disc: '#ffffff', mark: ink, ink, glow: false })
    edgeLine(ctx, choose ? token('--reward-border', '#A9760F') : palette(face.id).base, ink)
    return canvas
  }

  if (choose) {
    // Gold all over, rays out to the very edges and corners from the hand.
    const deep = token('--ochre-foreground', '#7A5200')
    const g = ctx.createRadialGradient(SIZE * 0.42, SIZE * 0.3, 30, CENTRE, CENTRE, SIZE * 0.78)
    g.addColorStop(0, GOLD.light)
    g.addColorStop(0.42, GOLD.mid)
    g.addColorStop(1, GOLD.deep)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.save()
    ctx.globalAlpha = 0.2
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(CENTRE, 470)
      ctx.arc(CENTRE, 470, 1100, a, a + Math.PI / 32)
      ctx.fill()
    }
    ctx.restore()
    ground(ctx, deep, 0.5)
    await title(ctx, face, words, { deep, text: '#ffffff', disc: deep, mark: '#ffffff', ink, strokeWidth: 1.75 })
    edgeLine(ctx, deep, ink)
    return canvas
  }

  // The world over the whole face, then the category's colour through it: multiplied with
  // its light tone (the white sky turns to colour) and a soft wash of its own hue.
  const c = palette(face.id)
  ctx.fillStyle = c.light
  ctx.fillRect(0, 0, SIZE, SIZE)
  try {
    cover(ctx, await loadImage(face.art!), FRAMING[face.id])
  } catch {
    // Without its world the face keeps its colour.
  }
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = c.light
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.globalCompositeOperation = 'color'
  ctx.globalAlpha = 0.35
  ctx.fillStyle = c.soft
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  // The ground deepens into the category's own colour from the middle down: the name is
  // printed into the world there, not on a label. A light from the top left.
  ground(ctx, c.base, 0.4)
  const sheen = ctx.createRadialGradient(SIZE * 0.3, SIZE * 0.22, 0, SIZE * 0.3, SIZE * 0.22, SIZE * 0.8)
  sheen.addColorStop(0, 'rgba(255,255,255,0.18)')
  sheen.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, SIZE, SIZE)
  await title(ctx, face, words, { deep: c.base, text: '#ffffff', disc: c.base, mark: '#ffffff', ink })
  edgeLine(ctx, c.base, ink)
  return canvas
}

function ground(ctx: CanvasRenderingContext2D, deep: string, from: number) {
  const g = ctx.createLinearGradient(0, SIZE * from, 0, SIZE)
  g.addColorStop(0, hexA(deep, 0))
  g.addColorStop(0.35, hexA(deep, 0.72))
  g.addColorStop(0.7, hexA(deep, 0.9))
  g.addColorStop(1, hexA(deep, 0.96))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, SIZE, SIZE)
}

function edgeLine(ctx: CanvasRenderingContext2D, deep: string, ink: string) {
  ctx.lineJoin = 'miter'
  ctx.strokeStyle = deep
  ctx.lineWidth = 2 * (EDGE.ink + EDGE.band)
  ctx.strokeRect(0, 0, SIZE, SIZE)
  ctx.strokeStyle = ink
  ctx.lineWidth = 2 * EDGE.ink
  ctx.strokeRect(0, 0, SIZE, SIZE)
}

type TitleStyle = {
  deep: string
  text: string
  disc: string
  mark: string
  ink: string
  glow?: boolean
  strokeWidth?: number
}

// Icon and name as one centred block in the lower middle of the face: the icon on a small
// disc of the face's deep colour, the name large below it (two-word names on two lines),
// white with a soft outline of that same colour. No box behind it.
async function title(
  ctx: CanvasRenderingContext2D,
  face: FaceArt,
  words: string[],
  { deep, text, disc, mark, ink, glow = true, strokeWidth = 2 }: TitleStyle,
) {
  // A long single word (Disinformation) may run a little wider and narrower.
  const maxWidth = SIZE - 2 * (words.length > 1 ? FLAT : 0.1 * SIZE)
  let size = words.length > 1 ? 156 : 172
  let squeeze = 1
  for (;;) {
    ctx.font = `850 ${size}px ${FONT}`
    const width = Math.max(...words.map((word) => ctx.measureText(word).width))
    if (width <= maxWidth || size <= 60) break
    if (width * 0.8 <= maxWidth) {
      squeeze = maxWidth / width
      break
    }
    size -= 4
  }
  const lineHeight = size * 0.98
  const r = words.length > 1 ? 82 : 96
  // Held up off the bottom edge: the block sits in the lower middle, not on the edge.
  const textTop = SIZE - FLAT - 44 - lineHeight * words.length
  const iconY = textTop - 30 - r

  if (glow) {
    const g = ctx.createRadialGradient(CENTRE, iconY, r * 0.8, CENTRE, iconY, r * 2)
    g.addColorStop(0, hexA(disc, 0.35))
    g.addColorStop(1, hexA(disc, 0))
    ctx.fillStyle = g
    ctx.fillRect(CENTRE - r * 2, iconY - r * 2, r * 4, r * 4)
  }
  ctx.beginPath()
  ctx.arc(CENTRE, iconY, r, 0, Math.PI * 2)
  ctx.fillStyle = disc
  ctx.fill()
  ctx.lineWidth = 10
  ctx.strokeStyle = text === '#ffffff' ? 'rgba(255,255,255,0.92)' : ink
  ctx.stroke()
  try {
    const icon = await svgImage(face.icon(mark, strokeWidth))
    const s = r * 1.3
    ctx.drawImage(icon, CENTRE - s / 2, iconY - s / 2, s, s)
  } catch {
    // The name still says it.
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  words.forEach((word, i) => {
    ctx.save()
    ctx.translate(CENTRE, textTop + lineHeight * (i + 0.5) + size * 0.04)
    ctx.scale(squeeze, 1)
    if (text === '#ffffff') {
      // A soft outline and shadow of the face's deep colour: legible over any part of
      // the world, without a box.
      ctx.shadowColor = hexA(deep, 0.7)
      ctx.shadowBlur = 20
      ctx.shadowOffsetY = 5
      ctx.strokeStyle = deep
      ctx.lineWidth = 14
      ctx.strokeText(word, 0, 0)
      ctx.shadowColor = 'transparent'
    }
    ctx.fillStyle = text
    ctx.fillText(word, 0, 0)
    ctx.restore()
  })
}
