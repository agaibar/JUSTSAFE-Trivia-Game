// The 3D die (three.js): one rounded-box mesh with true rounded edges and corners, lit by
// a fixed light, casting a real shadow on an invisible floor. It only shows what the game
// decided: rest, a throw that lands on a given side, the "Choose" glow, the Home spin.
// It draws only while something moves (and only while on screen).
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { ROLL_LANDING, ROLL_SPIN_START } from '@/components/trivia/motion'

// Box sides in three.js material order (+x, -x, +y, -y, +z, -z): the outward normal and
// the direction that is "up" in that side's texture.
const SIDES: { n: [number, number, number]; up: [number, number, number] }[] = [
  { n: [1, 0, 0], up: [0, 1, 0] },
  { n: [-1, 0, 0], up: [0, 1, 0] },
  { n: [0, 1, 0], up: [0, 0, -1] },
  { n: [0, -1, 0], up: [0, 0, 1] },
  { n: [0, 0, 1], up: [0, 1, 0] },
  { n: [0, 0, -1], up: [0, 1, 0] },
]

// The die's face positions (front, right, back, left, top, bottom, as TriviaDie orders
// them) on the box sides.
export const POSITION_SIDE = [4, 0, 5, 1, 2, 3]

// The rotation that brings a side to the front, its texture upright.
function frontOf(side: number): THREE.Quaternion {
  const n = new THREE.Vector3(...SIDES[side].n)
  const up = new THREE.Vector3(...SIDES[side].up)
  const x = new THREE.Vector3().crossVectors(up, n)
  const basis = new THREE.Matrix4().makeBasis(x, up, n)
  return new THREE.Quaternion().setFromRotationMatrix(basis).invert()
}

// At rest: tilted so three faces show (front, right, top). After a roll: the result face
// to the front, slightly turned so the die keeps its volume.
const IDLE_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, -0.58, 0, 'XYZ'))
const RESULT_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.24, 0, 'XYZ'))
const pose = (tilt: THREE.Quaternion, side: number) => tilt.clone().multiply(frontOf(side))
const REST = pose(IDLE_TILT, POSITION_SIDE[0])
// Home: less from above (the top face a narrower band), the die more from the front.
const HOME_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, -0.58, 0, 'XYZ'))
const HOME_REST = pose(HOME_TILT, POSITION_SIDE[0])
const HOME_CAMERA: [number, number] = [0.2, 0.04]

// The throw, as the CSS keyframes (trivia-die-roll): [time, height, sideways, squash x, y].
// Heights as the CSS die's: the top of the throw is 46% of the die's box (0.58 here),
// so the die stays in the space above it on every screen.
const KEYS = [
  [0, 0, 0, 1, 1],
  [0.12, -0.05, 0, 1.1, 0.86],
  [0.2, 0.14, -0.04, 0.94, 1.08],
  [0.38, 0.58, -0.22, 1, 1],
  [0.6, 0.26, 0.14, 1, 1],
  [ROLL_LANDING, 0, 0, 1.1, 0.88],
  [0.84, 0.12, 0, 0.97, 1.04],
  [0.91, 0, 0, 1.04, 0.95],
  [1, 0, 0, 1, 1],
]
const smooth = (t: number) => t * t * (3 - 2 * t)
function keyAt(p: number): number[] {
  for (let i = 1; i < KEYS.length; i++) {
    if (p <= KEYS[i][0]) {
      const a = KEYS[i - 1]
      const b = KEYS[i]
      const t = smooth((p - a[0]) / (b[0] - a[0]))
      return a.map((v, k) => v + (b[k] - v) * t)
    }
  }
  return KEYS[KEYS.length - 1]
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

const SPIN_MS = 900 // the Home spin, as home-die-spin
const FRONTAL = window.matchMedia('(min-width: 64rem)') // desktop view (see resize)
const FRAME = 1.5 // the view: a square this many times the die's box (see resize)
const GLOW_MS = 900 // the "Choose" glow

export type DieSceneOptions = {
  highContrast: boolean
  reducedMotion: () => boolean
  rollMs: number
  // Home: its own resting pose and view (HOME_TILT, HOME_CAMERA); never thrown there.
  home?: boolean
}

type Material = THREE.MeshStandardMaterial

export class DieScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)
  private holder = new THREE.Group() // height and squash
  private mesh: THREE.Mesh | null = null
  private materials: Material[] = []
  private contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private observer: ResizeObserver
  private visibility: IntersectionObserver
  private visible = true
  private raf = 0
  private state: 'idle' | 'rolling' | 'settled' = 'idle'
  private roll: { start: number; from: THREE.Quaternion; to: THREE.Quaternion; axis: THREE.Vector3 } | null = null
  private spin: { start: number; done: () => void } | null = null
  private glow: { start: number; material: Material } | null = null
  private clock = performance.now()

  private container: HTMLElement
  private options: DieSceneOptions
  private restPose: THREE.Quaternion

  constructor(container: HTMLElement, options: DieSceneOptions) {
    this.container = container
    this.restPose = options.home ? HOME_REST : REST
    this.options = options
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    // Home: the die is small beside the board, so its faces (1024px textures) are reduced
    // about tenfold, and the GPU's filtering softens their lines and words. Drawn at twice
    // the screen's density there (a small, still canvas: cheap), the browser's own
    // reduction keeps them crisp. The game's larger dice keep the screen's density.
    const density = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(options.home ? density * 2 : density)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.domElement.setAttribute('aria-hidden', 'true')
    container.append(renderer.domElement)
    this.renderer = renderer

    const { scene } = this
    const highContrast = options.highContrast
    // Soft studio reflections (no image file): the gold face and the plastic catch them.
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    scene.environmentIntensity = highContrast ? 0 : 0.45
    scene.add(new THREE.HemisphereLight(0xffffff, 0xf2e6d0, highContrast ? 2.6 : 1.9))
    const key = new THREE.DirectionalLight(0xffffff, highContrast ? 0.8 : 2.1)
    key.position.set(-2.4, 6, 3.4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = key.shadow.camera.bottom = -2.2
    key.shadow.camera.right = key.shadow.camera.top = 2.2
    key.shadow.radius = 6
    key.shadow.bias = -0.0008
    scene.add(key)

    // The floor: invisible, it only receives the shadow; plus a soft contact shadow.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.2 }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.5
    floor.receiveShadow = true
    scene.add(floor)
    this.contact = contactShadow()
    scene.add(this.contact)

    scene.add(this.holder)

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(container)
    this.visibility = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
      this.request()
    })
    this.visibility.observe(container)
    this.resize()
  }

  // The six faces, in box side order.
  setFaces(canvases: HTMLCanvasElement[]) {
    const { highContrast } = this.options
    this.materials.forEach((m) => {
      m.map?.dispose()
      m.dispose()
    })
    this.materials = canvases.map((canvas, side) => {
      const texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
      const gold = canvas.dataset.choose === 'true'
      return new THREE.MeshStandardMaterial({
        map: texture,
        // Plastic for the categories; "Choose", a warm metal that catches the light.
        roughness: gold ? 0.3 : 0.55,
        metalness: gold && !highContrast ? 0.55 : 0,
        emissive: new THREE.Color(gold ? '#E9B43A' : '#000000'),
        emissiveIntensity: 0,
        name: `side-${side}`,
      })
    })
    if (!this.mesh) {
      // A real rounded box: segments round every edge and corner (radius 0.14 of the side).
      this.mesh = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 7, 0.14), this.materials)
      this.mesh.castShadow = true
      this.mesh.quaternion.copy(this.restPose)
      this.holder.add(this.mesh)
    } else {
      this.mesh.material = this.materials
    }
    this.request()
  }

  // One face drawn again (the final die: its hidden face reveals its category on landing).
  setFace(side: number, canvas: HTMLCanvasElement) {
    const material = this.materials[side]
    if (!(material instanceof THREE.MeshStandardMaterial)) return
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
    material.map?.dispose()
    material.map = texture
    material.roughness = 0.55
    material.metalness = 0
    material.needsUpdate = true
    this.request()
  }

  // Back at rest, ready to be thrown.
  rest() {
    this.state = 'idle'
    this.roll = null
    this.glow = null
    this.mesh?.quaternion.copy(this.restPose)
    this.holder.position.set(0, 0, 0)
    this.holder.scale.set(1, 1, 1)
    this.materials.forEach((m) => (m.emissiveIntensity = 0))
    this.request()
  }

  // The die is thrown and lands on `side` (the game decided it; this only shows it).
  // `instant`: already landed (reduced motion, or the view came back mid-turn).
  throw(side: number, instant: boolean) {
    if (!this.mesh) return
    this.materials.forEach((m) => (m.emissiveIntensity = 0))
    this.glow = null
    const to = pose(RESULT_TILT, side)
    if (instant || this.options.reducedMotion()) {
      this.mesh.quaternion.copy(to)
      this.holder.position.set(0, 0, 0)
      this.holder.scale.set(1, 1, 1)
      this.state = 'settled'
    } else {
      const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
      this.roll = { start: performance.now(), from: this.mesh.quaternion.clone(), to, axis }
      this.state = 'rolling'
    }
    this.request()
  }

  // "Choose": the gold face lights up once, then keeps a soft glow.
  reward(side: number) {
    const material = this.materials[side]
    if (!material) return
    if (this.options.reducedMotion()) {
      material.emissiveIntensity = 0.05
    } else {
      this.glow = { start: performance.now(), material }
    }
    this.request()
  }

  // Home: one turn like a top, with a small hop, then back to rest.
  spinOnce(done: () => void) {
    if (this.state !== 'idle' || this.options.reducedMotion()) return done()
    this.spin = { start: performance.now(), done }
    this.request()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.observer.disconnect()
    this.visibility.disconnect()
    this.materials.forEach((m) => {
      m.map?.dispose()
      m.dispose()
    })
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    // Desktop (the die's size changes across 1024px, so this runs then): the camera a
    // little lower, so the die reads more from the front. Phones keep the higher view.
    // Home: lower still, at every size.
    const [y, target] = this.options.home ? HOME_CAMERA : FRONTAL.matches ? [0.45, 0.06] : [0.9, 0.12]
    this.camera.position.set(0, y, 3.8)
    this.camera.lookAt(0, target, 0)
    // The die is framed in a square 1.5 times its box, centred on it. The canvas reaches
    // beyond that square (trivia.css) only so the throw has room; the view is the same
    // square, widened to the canvas, so the die keeps its size and place.
    const box = this.container.parentElement?.clientWidth || w / FRAME
    const frame = box * FRAME
    const margin = (frame - box) / 2
    this.camera.aspect = 1
    this.camera.setViewOffset(
      frame,
      frame,
      this.container.offsetLeft + margin,
      this.container.offsetTop + margin,
      w,
      h,
    )
    this.camera.updateProjectionMatrix()
    this.request()
  }

  // One more frame; the loop keeps going only while something moves.
  private request() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  private frame = () => {
    this.raf = 0
    if (!this.mesh) return
    const now = performance.now()
    let moving = false

    if (this.roll) {
      const p = Math.min(1, (now - this.roll.start) / this.options.rollMs)
      const [, y, x, sx, sy] = keyAt(p)
      this.holder.position.set(x, y, 0)
      this.holder.scale.set(sx, sy, sx)
      // After the crouch, the spin: two whole turns around a random axis that unwind as
      // the die comes down onto its result.
      const e = easeInOut(Math.min(1, Math.max(0, (p - ROLL_SPIN_START) / 0.64)))
      const spin = new THREE.Quaternion().setFromAxisAngle(this.roll.axis, (1 - e) * Math.PI * 4)
      this.mesh.quaternion.slerpQuaternions(this.roll.from, this.roll.to, e).premultiply(spin)
      if (p >= 1) {
        this.mesh.quaternion.copy(this.roll.to)
        this.roll = null
        this.state = 'settled'
      } else {
        moving = true
      }
    } else if (this.spin) {
      const p = Math.min(1, (now - this.spin.start) / SPIN_MS)
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), easeInOut(p) * Math.PI * 2)
      this.mesh.quaternion.copy(this.restPose).premultiply(turn)
      this.holder.position.y = Math.sin(p * Math.PI) * 0.12
      if (p >= 1) {
        const { done } = this.spin
        this.spin = null
        this.mesh.quaternion.copy(this.restPose)
        this.holder.position.y = 0
        done()
      } else {
        moving = true
      }
    } else if (this.state === 'idle' && !this.options.reducedMotion()) {
      // A slow breath, ready to be thrown (as the CSS idle).
      this.holder.position.y = Math.sin(((now - this.clock) / 1000) * 1.96) * 0.025 + 0.025
      moving = true
    }

    if (this.glow) {
      const p = (now - this.glow.start) / GLOW_MS
      this.glow.material.emissiveIntensity = p >= 1 ? 0.05 : 0.05 + Math.sin(Math.min(1, p) * Math.PI) * 0.45
      if (p >= 1) this.glow = null
      else moving = true
    }

    // The contact shadow tightens and fades as the die rises.
    const h = Math.max(0, this.holder.position.y)
    this.contact.scale.setScalar(1 - h * 0.35)
    this.contact.material.opacity = 0.32 * (1 - Math.min(0.7, h * 0.7))
    this.renderer.render(this.scene, this.camera)
    if (moving && this.visible) this.request()
  }
}

function contactShadow() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  g.addColorStop(0, 'rgba(27,37,48,0.9)')
  g.addColorStop(1, 'rgba(27,37,48,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -0.499
  return mesh
}
