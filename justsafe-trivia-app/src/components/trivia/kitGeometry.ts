// The shape of the Trivia Resilience Kit (V5.2): a central core and four organic
// territories, one per category, each split into its two parts (4 × 2 = 8). Presentation
// only: computed once, in a 200 × 200 box centred on (0, 0). Neighbouring shapes share
// the same border curve, so the pieces fit like a puzzle.

const CORE = 27
const STEP = 45
// The organic outer edge.
const outer = (deg: number) => {
  const a = (deg * Math.PI) / 180
  return 91 + 3.5 * Math.sin(3 * a + 0.4) + 2.5 * Math.sin(7 * a)
}

type Point = [number, number]

// Border j (angle -180° + 45° × j), from the core (t = 0) to the outer edge (t = 1).
// Between categories (even j): a puzzle tab; between the two parts of a piece: a light wave.
function border(j: number): Point[] {
  const deg = -180 + STEP * j
  const a = (deg * Math.PI) / 180
  const tab = j % 4 === 0 ? 1 : -1
  const points: Point[] = []
  for (let i = 0; i <= 28; i++) {
    const t = i / 28
    const r = CORE + t * (outer(deg) - CORE)
    const d = j % 2 === 0 ? 8 * tab * Math.exp(-(((t - 0.55) / 0.13) ** 2)) : 2.5 * Math.sin(2 * Math.PI * t)
    points.push([r * Math.cos(a) - d * Math.sin(a), r * Math.sin(a) + d * Math.cos(a)])
  }
  return points
}

const BORDERS = Array.from({ length: 8 }, (_, j) => border(j))

const fmt = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`

// The shape between borders `from` and `to` (to > from): out along the first border, the
// outer edge, back along the second, then the core's arc.
function sector(from: number, to: number) {
  const startDeg = -180 + STEP * from
  const endDeg = -180 + STEP * to
  const edge: Point[] = []
  for (let deg = startDeg + 3; deg < endDeg; deg += 3) {
    const a = (deg * Math.PI) / 180
    edge.push([outer(deg) * Math.cos(a), outer(deg) * Math.sin(a)])
  }
  const out = BORDERS[from]
  const back = [...BORDERS[to % 8]].reverse()
  const points = [...out, ...edge, ...back]
  const inner = out[0]
  const d = `M${fmt(points[0])}L${points.slice(1).map(fmt).join('L')}A${CORE} ${CORE} 0 0 0 ${fmt(inner)}Z`
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const box = { x: Math.min(...xs), y: Math.min(...ys), width: 0, height: 0 }
  box.width = Math.max(...xs) - box.x
  box.height = Math.max(...ys) - box.y
  return { d, box }
}

// The quarter each category (Kit order) holds, as the four are read everywhere else — the
// Kit's pieces, Choose a category (2026-11-26): top left, top right, bottom left, bottom
// right. Quarter q runs from -180° + 90° × q, clockwise from the left (0 top left, 1 top
// right, 2 bottom right, 3 bottom left).
const QUARTER_OF = [0, 1, 3, 2]

// Category k holds its quarter; its icon sits in the middle of the quarter, pushed out
// when the category is active.
export const KIT_TERRITORIES = Array.from({ length: 4 }, (_, k) => {
  const q = QUARTER_OF[k]
  const mid = ((-135 + 90 * q) * Math.PI) / 180
  return {
    ...sector(2 * q, 2 * q + 2),
    parts: [sector(2 * q, 2 * q + 1), sector(2 * q + 1, 2 * q + 2)],
    icon: { x: 61 * Math.cos(mid), y: 61 * Math.sin(mid) },
    out: { x: Math.cos(mid), y: Math.sin(mid) },
  }
})

export const KIT_CORE = CORE
