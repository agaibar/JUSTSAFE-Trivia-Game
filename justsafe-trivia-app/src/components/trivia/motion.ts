// Trivia motion system: the few durations every Trivia animation uses, so they feel like
// one game. The same values exist as CSS variables in trivia.css (--motion-*); keep both
// in step. Every animation respects prefers-reduced-motion (index.css shortens them to
// an instant; scripted animations check reducedMotion()).

export const MOTION = {
  // Hover and press feedback.
  micro: 150,
  // Screen changes: die → question, a turn passing, the Kit of the new player.
  standard: 320,
  // Moments that matter: the category reveal, a correct answer.
  emphasis: 500,
  // The die: crouch, launch, tumble, land, settle.
  roll: 1600,
  // The reward: appears in the centre, holds, flies to the Kit.
  rewardAppear: 400,
  rewardHold: 300,
  rewardFly: 700,
} as const

export const EASE = {
  // Things arriving and settling.
  out: 'cubic-bezier(0.2, 0.7, 0.25, 1)',
  // Things that speed up then slow down (the spin, the flight).
  inOut: 'cubic-bezier(0.45, 0, 0.2, 1)',
} as const

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
