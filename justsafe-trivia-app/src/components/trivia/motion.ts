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
  // The reward: appears in the centre, holds, flies to the Kit (2026-12-17: the flight
  // 0.1 s longer, so the part is followed into its piece).
  rewardAppear: 400,
  rewardHold: 300,
  rewardFly: 800,
} as const

// Moments of the die's throw, as shares of MOTION.roll: the spin starts after the crouch,
// and the die first touches the ground. The 3D throw (DieScene) and the CSS die's
// keyframes (trivia.css: trivia-die-roll, 76%) are built on them; the roll's sounds are
// timed with them (TriviaDieView), so what is heard matches what is seen.
export const ROLL_SPIN_START = 0.16
export const ROLL_LANDING = 0.76

export const EASE = {
  // Things arriving and settling.
  out: 'cubic-bezier(0.2, 0.7, 0.25, 1)',
  // Things that speed up then slow down (the spin, the flight).
  inOut: 'cubic-bezier(0.45, 0, 0.2, 1)',
} as const

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
