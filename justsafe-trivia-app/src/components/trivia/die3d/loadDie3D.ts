type Die3DModule = typeof import('@/components/trivia/die3d/TriviaDie3D')

// The 3D die and three.js: a separate chunk, loaded only where a die is shown — and
// started early by the Welcome screen, so Home's die is ready when Home appears. One
// request: every caller shares it.
let chunk: Promise<Die3DModule> | undefined
let loaded: Die3DModule | undefined
export function loadDie3D() {
  chunk ??= import('@/components/trivia/die3d/TriviaDie3D').then((module) => (loaded = module))
  return chunk
}

// The 3D die, once its chunk is here (else undefined): shown at once, without waiting
// for a Suspense boundary.
export const loadedDie3D = () => loaded?.default
