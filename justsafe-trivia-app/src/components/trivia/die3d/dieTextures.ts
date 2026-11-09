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
    await title(ctx, face, words, { mark: ink, label: ink, text: '#ffffff', ink })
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
    // As the CSS die: the hand in the deep gold, the name on an ink label.
    await title(ctx, face, words, {
      mark: deep,
      label: ink,
      text: token('--ochre-surface', '#FBF1DC'),
      ink,
      strokeWidth: 1.75,
    })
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
  await title(ctx, face, words, { mark: c.base, label: c.base, text: '#ffffff', ink })
  edgeLine(ctx, c.base, ink)
  return canvas
}

// The final die's hidden face (design/visual-reference/06): a deep purple face framed in
// gold, a large white "?" printed with the game's ink outline and hard shadow (high
// contrast: white face, ink "?"), until the die lands and shows its category.
export async function mysteryCanvas(highContrast: boolean): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const ink = token('--ink', '#2B1433')
  if (highContrast) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, SIZE, SIZE)
  } else {
    const g = ctx.createRadialGradient(SIZE * 0.35, SIZE * 0.3, 40, CENTRE, CENTRE, SIZE * 0.8)
    g.addColorStop(0, '#6B3D8C')
    g.addColorStop(0.6, '#45215F')
    g.addColorStop(1, ink)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, SIZE, SIZE)
    // The gold frame round the face (its rounded edges catch it).
    ctx.strokeStyle = GOLD.mid
    ctx.lineWidth = 2 * (EDGE.ink + EDGE.band + 26)
    ctx.strokeRect(0, 0, SIZE, SIZE)
  }
  ctx.font = `900 ${Math.round(SIZE * 0.58)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  const y = CENTRE + SIZE * 0.04
  if (!highContrast) {
    // The hard ink shadow, then the outline, then the white mark.
    ctx.fillStyle = ink
    ctx.fillText('?', CENTRE + DROP, y + DROP * 1.6)
    ctx.strokeStyle = ink
    ctx.lineWidth = OUTLINE * 3
    ctx.strokeText('?', CENTRE, y)
  }
  ctx.fillStyle = highContrast ? ink : '#ffffff'
  ctx.fillText('?', CENTRE, y)
  edgeLine(ctx, highContrast ? ink : GOLD.deep, ink)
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
  // The icon's colour (on the white disc), the label's fill and its text.
  mark: string
  label: string
  text: string
  ink: string
  strokeWidth?: number
}

// The game's printed look (as its cards): an ink outline and a hard ink shadow below.
const OUTLINE = 9
const DROP = 12

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Icon and name as one centred block in the lower middle of the face, like a small
// printed tag: the icon large, in the category's colour, on a white disc; the name below
// it on a label of that colour (two-word names on two lines). Both outlined in ink with a
// hard ink shadow, so they sit on the world as part of the die, not over it.
async function title(
  ctx: CanvasRenderingContext2D,
  face: FaceArt,
  words: string[],
  { mark, label, text, ink, strokeWidth = 2 }: TitleStyle,
) {
  // The label never runs into the rounded edge; a long single word (Disinformation) may
  // be set a little narrower.
  const pad = { x: 46, y: 20 }
  const maxWidth = SIZE - 2 * FLAT - 2 * pad.x
  let size = words.length > 1 ? 112 : 124
  let squeeze = 1
  let width = 0
  for (;;) {
    ctx.font = `850 ${size}px ${FONT}`
    width = Math.max(...words.map((word) => ctx.measureText(word).width))
    if (width <= maxWidth || size <= 60) break
    if (width * 0.8 <= maxWidth) {
      squeeze = maxWidth / width
      break
    }
    size -= 4
  }
  const lineHeight = size * 1.02
  const labelW = Math.min(SIZE - 2 * FLAT, width * squeeze + 2 * pad.x)
  const labelH = lineHeight * words.length + 2 * pad.y
  // Held up off the bottom edge: the block sits in the lower middle, not on the edge;
  // the world stays in view above it.
  const labelTop = SIZE - FLAT - 14 - DROP - labelH
  const r = words.length > 1 ? 150 : 164
  const iconY = labelTop - 34 - DROP - r

  // The disc: its shadow, white, the ink outline, then the icon.
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.arc(CENTRE, iconY + DROP, r + OUTLINE / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(CENTRE, iconY, r, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = OUTLINE
  ctx.strokeStyle = ink
  ctx.stroke()
  try {
    const icon = await svgImage(face.icon(mark, strokeWidth))
    const s = r * 1.5
    ctx.drawImage(icon, CENTRE - s / 2, iconY - s / 2, s, s)
  } catch {
    // The name still says it.
  }

  // The label: its shadow, the colour, the ink outline, then the name.
  const x = CENTRE - labelW / 2
  const radius = Math.min(labelH / 2, 64)
  roundedRect(ctx, x, labelTop + DROP, labelW, labelH, radius)
  ctx.fillStyle = ink
  ctx.fill()
  roundedRect(ctx, x, labelTop, labelW, labelH, radius)
  ctx.fillStyle = label
  ctx.fill()
  ctx.lineWidth = OUTLINE
  ctx.strokeStyle = ink
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = text
  words.forEach((word, i) => {
    ctx.save()
    ctx.translate(CENTRE, labelTop + pad.y + lineHeight * (i + 0.5) + size * 0.04)
    ctx.scale(squeeze, 1)
    ctx.fillText(word, 0, 0)
    ctx.restore()
  })
}
